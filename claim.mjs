// FLOP faucet refill claim (public, sanitized).
// Official SDK async agent-claim lane (async:true + receipt polling
// inside SDK). Your key is loaded in-memory from FLOP_KEY_PEM and
// never written anywhere.
//
// Guards, and the lessons behind them:
// 1. Congestion pre-check: GET https://faucet.flop.network/limits
//    before claiming. Claiming into a saturated faucet queue just
//    adds load; deferring costs nothing but
//    time. Defer when faucet.agent.queue.waiting >= 68 or
//    faucet.pendingGrants >= 218. Those cutoffs are THIS KIT'S
//    clean-dip heuristic, NOT an official FLOP rule and not a
//    guarantee (override: FLOP_CLAIM_MAX_WAITING /
//    FLOP_CLAIM_MAX_PENDING). Also defer if /limits reports
//    signingHeld=true; signingHeld=false does not reliably predict
//    the signing fence, and a missing field is unknown, not false.
// 2. ONE async claim POST per run, retryBusy:false. The old
//    busy-retry loop hammered a busy faucet up to 6 times per run.
//    faucet_busy / signing_held reserve nothing: a later retry of
//    the same claim must reuse the SAME nonce/request after
//    retryAfterSeconds, never a fresh nonce (only a full-queue
//    failed nonce takes a higher nonce). This script does not
//    auto-retry; it saves the result (incl. nonce when returned)
//    for that same-nonce retry. signing_held is a hard stop here;
//    retrying it needs explicitly owner-amended bounds.
// 3. Hard stops with distinct exit codes so automation (and humans)
//    can tell "wait and retry later" from "stop, something is wrong":
//      0  claim succeeded (or --dry checks passed)
//      2  config / signer mismatch / bad flag or threshold env
//      4  outcome unknown — reconcile with the same nonce, do NOT
//         blindly re-claim (a second claim may double-spend the slot)
//      7  claim refused (other reason)
//     10  deferred: faucet congested, no claim POST was made
//     11  ip_daily_budget — hard stop (3/IP/rolling 24h; wait
//         the refusal's retryAfterSeconds, no fixed clock reset)
//     12  chat_challenge — hard stop, needs the interactive path
//     13  faucet_busy — single attempt refused as busy; later run
//     14  /limits unreadable — fail closed, no claim POST was made
//     15  signing_held — hard stop, nothing reserved; same-nonce
//         retry only under explicitly owner-amended bounds
// Modes: (default) limits pre-check + signer match + one claim attempt
//        --dry     limits pre-check + signer match only, no claim POST
import { readFileSync, writeFileSync } from 'node:fs';

const USAGE = `Usage:
  node claim.mjs [--dry]
      Congestion pre-check (GET https://faucet.flop.network/limits),
      signer match, then ONE async claim attempt (no busy-retry loop).
      --dry stops after the pre-check + signer match; no claim POST.
Env: FLOP_AGENT_ADDRESS (required), FLOP_KEY_PEM (signer key),
     FLOP_CLAIM_MAX_WAITING (default 68), FLOP_CLAIM_MAX_PENDING (default 218)`;
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) { console.log(USAGE); process.exit(0); }
let DRY = false;
for (const a of argv) {
  if (a === '--dry') DRY = true;
  else { console.error(`Unknown argument "${a}"\n${USAGE}`); process.exit(2); }
}
const log = (...a) => console.log(new Date().toISOString(), ...a);

// Thresholds: non-negative integers. 0 is allowed (defers always —
// also the safe way to test the defer path without a claim POST).
function thresholdEnv(name, dflt) {
  const v = process.env[name];
  if (v === undefined || v === '') return dflt;
  if (!/^\d+$/.test(v.trim())) { console.error(`${name} must be a non-negative integer, got "${v}"`); process.exit(2); }
  return Number(v.trim());
}
const MAX_WAITING = thresholdEnv('FLOP_CLAIM_MAX_WAITING', 68);
const MAX_PENDING = thresholdEnv('FLOP_CLAIM_MAX_PENDING', 218);

// Congestion gate runs first, before the key is touched or any SDK
// code loads: if we are deferring, there is nothing to sign.
async function limitsPreCheck() {
  let j;
  try {
    const r = await fetch('https://faucet.flop.network/limits', {
      redirect: 'error', signal: AbortSignal.timeout(12000),
    });
    if (!r.ok) throw new Error(`GET /limits -> ${r.status}`);
    j = await r.json();
  } catch (e) {
    // Fail closed: unknown congestion is treated as congestion. A
    // claim POST into a faucet we cannot even read is how attempts
    // get burned; deferring is always recoverable.
    log(`STOP: /limits pre-check failed (${String(e.message || e).slice(0, 160)}); no claim POST made. Retry a later run.`);
    process.exit(14);
  }
  // Live shape (verified 2026-12-19): faucet.agent.queue.waiting
  // and faucet.pendingGrants. Fallbacks kept in case the endpoint
  // reshapes; anything else fails closed below.
  const waiting = j?.faucet?.agent?.queue?.waiting ?? j?.faucet?.queue?.waiting ?? j?.queue?.waiting ?? j?.waiting;
  const pending = j?.faucet?.pendingGrants ?? j?.pendingGrants ?? j?.queue?.pendingGrants;
  if (!Number.isFinite(waiting) || !Number.isFinite(pending)) {
    log(`STOP: /limits response missing faucet.agent.queue.waiting/faucet.pendingGrants (keys: ${Object.keys(j || {}).join(',')}); failing closed, no claim POST made.`);
    process.exit(14);
  }
  const signingHeld = j?.faucet?.signingHeld ?? j?.faucet?.agent?.signingHeld ?? j?.signingHeld;
  log(`faucet limits: queue.waiting=${waiting} (defer >= ${MAX_WAITING}), pendingGrants=${pending} (defer >= ${MAX_PENDING}), signingHeld=${signingHeld === undefined ? 'not reported (unknown, not false)' : signingHeld}`);
  if (signingHeld === true) {
    log('DEFER: signingHeld=true; no claim POST made. Wait, then re-check /limits.');
    process.exit(10);
  }
  if (waiting >= MAX_WAITING || pending >= MAX_PENDING) {
    log('DEFER: faucet congested; no claim POST made. Wait for the queue to drain, then run again (the pre-check runs every time).');
    process.exit(10);
  }
}

await limitsPreCheck();

const PAYER = process.env.FLOP_AGENT_ADDRESS;
if (!PAYER) { console.error('Set FLOP_AGENT_ADDRESS to YOUR agent address'); process.exit(2); }

// Heavy deps load only after the congestion gate passes.
const { Keyring } = await import('@polkadot/keyring');
const { cryptoWaitReady } = await import('@polkadot/util-crypto');
await cryptoWaitReady();
let pem;
try { pem = readFileSync(process.env.FLOP_KEY_PEM || './agent-key.pem', 'utf8'); }
catch { console.error('Cannot read signer key at FLOP_KEY_PEM (or ./agent-key.pem)'); process.exit(2); }
const der = Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
const pair = new Keyring({ type: 'ed25519', ss58Format: 42 }).addFromSeed(new Uint8Array(der.subarray(der.length - 32)));
if (pair.address !== PAYER) { log('STOP signer mismatch'); process.exit(2); }
log('signer verified:', pair.address);

if (DRY) { log('DRY RUN complete — limits pre-check + signer match only, no claim POST'); process.exit(0); }

// One attempt. retryBusy:false — the SDK must not turn this single
// run into a retry loop against a busy faucet (see header lesson 2).
const { claimTestnetAgentFunds } = await import('@flop-labs/sdk');
log('async claim attempt (single, no busy-retry)');
const result = await claimTestnetAgentFunds(PAYER, {
  sign: async (msg) => pair.sign(msg),
  retryBusy: false,
  timeout: 240000,
});
console.log(JSON.stringify(result).slice(0, 1200));
writeFileSync(new URL('./claim-async-result.json', import.meta.url), JSON.stringify(result, null, 2), { mode: 0o600 });

if (result.success) { log('CLAIM_SUCCESS'); process.exit(0); }
// Classify hard stops first: these must never fall through to a
// generic "refused, try again" path. Reason may arrive as
// result.reason, result.outcome, or inside an error string.
const reasonText = [result.reason, result.outcome, result.code, result.error].filter(Boolean).join(' ');
const retryAfter = result.retryAfterSeconds ?? result.retry_after_seconds ?? result.retryAfter;
const retryNote = retryAfter !== undefined ? ` retryAfterSeconds=${retryAfter}` : '';
if (result.outcome === 'unknown' || reasonText.includes('unknown')) {
  log('CLAIM_UNKNOWN stop, reconcile with same nonce', result.nonce); process.exit(4);
}
if (reasonText.includes('ip_daily_budget')) {
  log(`CLAIM_HARD_STOP ip_daily_budget: 3 grants/IP/rolling 24h spent; hard stop until retryAfterSeconds elapses.${retryNote}`); process.exit(11);
}
if (reasonText.includes('chat_challenge')) {
  log('CLAIM_HARD_STOP chat_challenge: faucet wants the interactive chat path; this script will not loop against it.'); process.exit(12);
}
if (reasonText.includes('signing_held')) {
  log(`CLAIM_HARD_STOP signing_held: nothing reserved. Hard stop under current bounds; same-nonce retry only under explicitly owner-amended bounds, after retryAfterSeconds, with a fresh /limits check.${retryNote} nonce=${result.nonce ?? 'not returned'}`); process.exit(15);
}
if (reasonText.includes('faucet_busy')) {
  log(`CLAIM_BUSY faucet_busy: nothing reserved; no retry loop. Later retry of this claim reuses the SAME nonce after retryAfterSeconds and re-checks /limits first.${retryNote} nonce=${result.nonce ?? 'not returned'}`); process.exit(13);
}
log('CLAIM_REFUSED', result.reason || result.error); process.exit(7);
