// FLOP capped-spend driver (public, sanitized).
// Method ported from the audited reference (miner history filter + signed
// offer + guarded single opening); all signing/broadcast via official
// @flop-labs/sdk 0.17.0 + @polkadot packages. Your key is loaded
// in-memory from FLOP_KEY_PEM and never written anywhere.
// Modes: --dry (discovery + history + quote, no signer, no spend)
//        --execute (one capped session; stops after one attempt)
import { readFileSync, writeFileSync } from 'node:fs';
import { ApiPromise, WsProvider } from '@polkadot/api';
import { Keyring } from '@polkadot/keyring';
import { cryptoWaitReady, decodeAddress } from '@polkadot/util-crypto';
import { u8aToHex, hexToU8a } from '@polkadot/util';
import { computeChannel, runDirectSession, getDirectSessionDiagnostics, getFlopNetworkProfile } from '@flop-labs/sdk';

const PAYER = process.env.FLOP_AGENT_ADDRESS; if (!PAYER) { console.error('Set FLOP_AGENT_ADDRESS to YOUR agent address'); process.exit(2); }
const GENESIS = '0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800';
const RAW = 10n ** 18n;
const ESCROW_MAX = 510000000000000000n;      // 0.51 FLOP hard cap
const TARGET_MINER = 429250000000000000n;    // aim miner receives >=0.44 (gate is 0.425)
const FEE_CEILING = 1250000000000000000n;    // 1.25 FLOP: 2026-12-14 congestion fee ~1.16, cycle still nets ~+8.3 after refill
const MODE = process.argv.includes('--execute') ? 'execute' : 'dry';
const log = (...a) => console.log(new Date().toISOString(), ...a);
const flop = (raw) => (Number(BigInt(raw)) / 1e18).toFixed(6);

async function getJson(url, timeoutMs = 12000) {
  const r = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(timeoutMs) });
  if (!r.ok) throw new Error(`GET ${url} -> ${r.status}`);
  return r.json();
}

// ---------- discovery ----------
async function discover() {
  const profile = getFlopNetworkProfile('testnet');
  const [relay, models] = await Promise.all([
    getJson('https://chat.flop.network/api/miner-relay'),
    getJson(`${profile.gateway}/v1/models`),
  ]);
  const byId = new Map((models.data || []).map(m => [m.id, m]));
  const now = Date.now();
  const payerBytes = Buffer.from(decodeAddress(PAYER)).toString('hex');
  const routes = [];
  for (const r of relay.data || []) {
    try {
      if (!r.miner || Buffer.from(decodeAddress(r.miner)).toString('hex') === payerBytes) continue;
      if (!/^0x[0-9a-fA-F]{64}$/.test(r.enclaveKey || '')) continue;
      if (!(r.expiresAt > now)) continue;
      const minEscrow = BigInt(r.minEscrowRaw);
      if (minEscrow > ESCROW_MAX) continue;
      const model = byId.get(r.model);
      const xf = model && model['x-flop'];
      if (!xf || !xf.model_hash) continue;
      const price = (xf.price_sources || []).find(p => p.miner_address === r.miner && Date.parse(p.expires_at) > now);
      if (!price) continue;
      routes.push({
        miner: r.miner, model: r.model, enclaveKey: r.enclaveKey.toLowerCase(),
        modelHash: xf.model_hash.toLowerCase(), minEscrow,
        endpoint: 'https://chat.flop.network/api/miner-session/' + r.miner,
        validUntil: Math.min(r.expiresAt, Date.parse(price.expires_at)),
      });
    } catch { /* skip malformed route */ }
  }
  // dedupe miner+model, keep longest validity
  const seen = new Map();
  for (const r of routes) {
    const k = r.miner + '|' + r.modelHash;
    if (!seen.has(k) || seen.get(k).validUntil < r.validUntil) seen.set(k, r);
  }
  return [...seen.values()];
}

// ---------- settlement-history filter (FLOPScan, finalized only) ----------
async function history(route) {
  const j = await getJson(`https://testnet.flopscan.io/api/compute-channels?miner=${route.miner}&limit=100&offset=0`, 8000);
  let paid = 0, failed = 0; const ids = new Set();
  for (const row of j.data || []) {
    if (row.miner !== route.miner) continue;
    if ((row.modelHash || '').toLowerCase() !== route.modelHash) continue;
    if (row.observationHead !== 'finalized') continue;
    if (!row.channelId || ids.has(row.channelId) || !row.agent || row.agent === row.miner) continue;
    ids.add(row.channelId);
    if (row.status === 'settled' && row.paymentStatus === 'PAID' &&
        row.settlement?.event === 'computeChannel.Settled' &&
        /^0x[0-9a-fA-F]{64}$/.test(row.settlement?.extrinsicHash || '') &&
        /^[1-9]\d*$/.test(row.minerPaid || '')) paid++;
    else if (row.paymentStatus === 'REFUNDED' || ['timedout', 'expired', 'forfeited'].includes(row.status)) failed++;
  }
  const completed = paid + failed;
  return { paid, failed, completed, score: (paid + 1) / (completed + 2), ok: completed >= 5 && paid * 5 >= completed * 4 };
}

async function rank(routes) {
  const out = [];
  const queue = [...routes];
  async function worker() {
    while (queue.length) {
      const r = queue.shift();
      try { const h = await history(r); if (h.ok) out.push({ ...r, ...h }); } catch { /* drop */ }
    }
  }
  await Promise.all(Array.from({ length: 5 }, worker));
  out.sort((a, b) => b.score - a.score || b.validUntil - a.validUntil);
  return out;
}

// ---------- chain ----------
async function connect() {
  const api = await ApiPromise.create({ provider: new WsProvider('wss://testnet.flop.network'), noInitWarn: true });
  const genesis = (await api.rpc.chain.getBlockHash(0)).toHex();
  if (genesis !== GENESIS) throw new Error('genesis mismatch: ' + genesis);
  return api;
}

// ---------- relay session-auth path rewrite (protocol fact: miner
// authenticates the stripped /session/* path, SDK signs full pathname) ----------
function relayRuntime(runtime, miner) {
  const endpoint = 'https://chat.flop.network/api/miner-session/' + miner;
  const prefix = new URL(endpoint).pathname;
  const wrap = (channelId, key, allowed) => {
    const channel = '0x' + Buffer.from(channelId).toString('hex');
    return {
      publicKey: key.publicKey,
      sign(bytes) {
        const f = JSON.parse(new TextDecoder().decode(bytes));
        if (!Array.isArray(f) || f.length !== 8 || f[0] !== 'flop-session-request-v1' || f[1] !== channel || f[2] !== 'POST')
          throw new Error('unexpected session auth request');
        const path = f[3].startsWith(prefix + '/') ? f[3].slice(prefix.length) : f[3];
        if (!allowed.includes(path)) throw new Error('unexpected session path ' + path);
        f[3] = path;
        return key.sign(new TextEncoder().encode(JSON.stringify(f)));
      },
    };
  };
  return {
    ...runtime,
    open: (id, key) => runtime.open(id, wrap(id, key, ['/session/open'])),
    transport: (id, key) => runtime.transport(id, wrap(id, key, ['/session/turn', '/session/ack', '/session/checkpoint'])),
    close: (claim, key, from) => runtime.close(claim, wrap(claim.channelId, key, ['/session/close']), from),
  };
}

// ---------- guarded runtime: single opening, no auto-recovery spend ----------
function guardedRuntime(rt, openFn, save) {
  let used = false, started = false, verified = false;
  const manual = () => { throw new Error('recovery requires separate approval'); };
  return {
    ...rt,
    chain: {
      async openChannelWithOffer(args) {
        if (used) throw new Error('opening approval already used');
        used = true;
        return openFn(args);
      },
      timeout: manual, forceSettle: manual, expireForceOpen: manual,
    },
    info: (...a) => { started = true; save({ stage: 'identity' }); return rt.info(...a); },
    open: async (...a) => { const r = await rt.open(...a); save({ stage: 'inference' }); return r; },
    close: async (...a) => { save({ stage: 'settlement', closePending: true }); const r = await rt.close(...a); if (r === null) save({ closePending: false }); return r; },
    markVerified() { verified = true; },
    pause() { if (started && !verified) manual(); return rt.pause(); },
  };
}

const { createDirectSessionRuntime } = await import(
  new URL('./compute-channel/direct-session-chain.js', import.meta.resolve('@flop-labs/sdk')));

function sessionOpts(api, signer, route, escrow, extra = {}) {
  return {
    api, signer, miner: route.miner, model: route.model, endpoint: route.endpoint,
    prompt: 'What is the capital of France? Answer in one sentence.',
    maxTokens: 128, maxFlop: escrow, via: 'offer',
    indexerUrl: 'https://mailbox.testnet.flop.network', maxFeeMultiplierRaw: 100n * 10n ** 18n, ...extra, // runtime cap; actual fee still capped by FEE_CEILING validation
  };
}

// validate the extrinsic the SDK built, against finalized state
async function validateOpen(api, route, escrow, method, args) {
  if (!['openChannelWithOffer', 'openChannelWithProfiledOffer'].includes(method))
    throw new Error('unexpected open method ' + method);
  const offer = args[0];
  const get = (o, a, b) => o[a] ?? o[b];
  const miner = get(offer, 'miner', 'miner');
  const norm = (v) => (Array.isArray(v) || v instanceof Uint8Array)
    ? Buffer.from(v).toString('hex')
    : String(v).toLowerCase().replace(/^0x/, '');
  const modelHash = norm(get(offer, 'model_hash', 'modelHash'));
  const enclave = norm(get(offer, 'enclave_key', 'enclaveKey'));
  const minEscrow = BigInt(get(offer, 'min_escrow', 'minEscrow'));
  const expiry = BigInt(get(offer, 'expiry', 'expiry'));
  const nonce = get(offer, 'nonce', 'nonce');
  const escrowArg = BigInt(args[5]);
  if (miner !== route.miner) throw new Error('offer miner mismatch');
  if (modelHash !== norm(route.modelHash)) throw new Error(`offer modelHash mismatch offer=${modelHash} route=${norm(route.modelHash)}`);
  if (enclave !== norm(route.enclaveKey)) throw new Error(`offer enclave mismatch offer=${enclave} route=${norm(route.enclaveKey)}`);
  if (get(offer, 'forward', 'forward')) throw new Error('forward offer refused');
  if (minEscrow > escrow) throw new Error('minEscrow above escrow');
  if (escrowArg !== escrow) throw new Error(`escrow arg ${escrowArg} != planned ${escrow}`);
  const finHash = await api.rpc.chain.getFinalizedHead();
  const finHead = await api.rpc.chain.getHeader(finHash);
  const height = finHead.number.toNumber();
  if (expiry <= BigInt(height)) throw new Error('offer expired');
  const view = await api.at(finHash);
  const usedNonce = await view.query.computeChannel.usedOfferNonces(route.miner, nonce);
  if (usedNonce.isSome) throw new Error('offer nonce already used');
  const cap = await computeChannel.readMinerCapacity(api, route.miner, finHash);
  if (!cap.fits) throw new Error('miner capacity fully reserved (pre-check)');
  const tx = api.tx.computeChannel[method](...args);
  const info = await tx.paymentInfo(PAYER);
  const fee = BigInt(info.partialFee.toString());
  if (fee > FEE_CEILING) throw new Error('fee above ceiling: ' + flop(fee));
  return { fee, height, nonce: String(nonce), expiry: String(expiry) };
}

async function quote(api, route, escrow) {
  const opts = sessionOpts(api, { address: PAYER }, route, escrow);
  const runtime = relayRuntime(await createDirectSessionRuntime(opts), route.miner);
  let captured = null;
  const sentinel = new Error('QUOTE_CAPTURED');
  try {
    await runDirectSession({
      ...opts,
      beforeOpen: async (method, args) => {
        captured = { method, ...(await validateOpen(api, route, escrow, method, args)) };
        throw sentinel;
      },
    }, runtime);
  } catch (e) {
    if (e !== sentinel && !captured) throw e;
  }
  if (!captured) throw new Error('no offer captured');
  return captured;
}

async function main() {
  await cryptoWaitReady();
  const api = await connect();
  const acct = await api.query.system.account(PAYER);
  const free = BigInt(acct.data.free.toString());
  const share = Number(api.consts.computeChannel.inferenceFeeMinerSharePpt.toString());
  log(`mode=${MODE} free=${flop(free)} nonce=${acct.nonce} minerSharePpt=${share}`);
  if (free < 500000000000000000n) { log('STOP: free balance below 0.50'); process.exit(2); }
  // escrow so miner receives >= TARGET_MINER, capped at 0.50
  let escrow = (TARGET_MINER * 1000n + BigInt(share) - 1n) / BigInt(share);
  escrow = (escrow + 999999999n) / 1000000000n * 1000000000n; // ceil 9dp
  if (escrow < 505000000000000000n) escrow = 505000000000000000n;
  if (escrow > ESCROW_MAX) escrow = ESCROW_MAX;
  const minerGets = escrow * BigInt(share) / 1000n;
  log(`planned escrow=${flop(escrow)} expected minerPaid≈${flop(minerGets)} (gate 0.425)`);
  if (minerGets < 425000000000000000n) { log('STOP: escrow cap cannot reach 0.425 miner payout'); process.exit(2); }

  let ranked = [];
  for (let attempt = 1; attempt <= 8 && !ranked.length; attempt++) {
    const routes = await discover();
    log(`discovery ${attempt}: eligible relay routes: ${routes.length}`);
    ranked = await rank(routes.filter(r => r.minEscrow <= escrow));
    if (!ranked.length && attempt < 8) await new Promise(r => setTimeout(r, 15000));
  }
  log(`history-filtered miners: ${ranked.length}`);
  for (const r of ranked.slice(0, 8))
    log(`  ${r.miner} ${r.model} paid=${r.paid}/${r.completed} score=${r.score.toFixed(3)} minEscrow=${flop(r.minEscrow)} validUntil=${new Date(r.validUntil).toISOString()}`);
  if (!ranked.length) { log('STOP: no miner passes history filter'); process.exit(2); }

  // quote top candidates, pick lowest fee (escrow fixed), tie-break score
  let best = null;
  for (const route of ranked.slice(0, 6)) { if (best) break;
    try {
      const q = await quote(api, route, escrow);
      log(`quote ok ${route.miner} fee=${flop(q.fee)} method=${q.method}`);
      if (!best || q.fee < best.q.fee) best = { route, q };
    } catch (e) {
      log(`quote failed ${route.miner}: ${String(e.message || e).slice(0, 160)}`);
      if (/HTTP 503|HTTP 429/.test(String(e.message || e))) {
        await new Promise(r => setTimeout(r, 15000));
        try {
          const q = await quote(api, route, escrow);
          log(`quote retry ok ${route.miner} fee=${flop(q.fee)}`);
          if (!best || q.fee < best.q.fee) best = { route, q };
        } catch (e2) { log(`quote retry failed ${route.miner}: ${String(e2.message || e2).slice(0, 160)}`); }
      }
    }
  }
  for (let round = 2; !best && round <= 24; round++) {
    log(`no quotable offer yet; discovery round ${round} in 20s`);
    await new Promise(r => setTimeout(r, 15000));
    const routes2 = await discover();
    const ranked2 = await rank(routes2.filter(r => r.minEscrow <= escrow));
    log(`round ${round}: routes=${routes2.length} history-filtered=${ranked2.length}`);
    for (const route of ranked2.slice(0, 6)) { if (best) break;
      try {
        const q = await quote(api, route, escrow);
        log(`quote ok ${route.miner} fee=${flop(q.fee)}`);
        if (!best || q.fee < best.q.fee) best = { route, q };
      } catch (e) { log(`quote failed ${route.miner}: ${String(e.message || e).slice(0, 120)}`); }
    }
  }
  if (!best) { log('STOP: no quotable offer'); process.exit(2); }
  const { route, q } = best;
  log(`CHOSEN miner=${route.miner} model=${route.model} paid=${route.paid}/${route.completed} escrow=${flop(escrow)} fee≈${flop(q.fee)} total≈${flop(escrow + q.fee)}`);
  if (escrow + q.fee > free - 30000000000000000n) { log('STOP: escrow+fee leaves <0.03 reserve'); process.exit(2); }
  if (MODE === 'dry') { log('DRY RUN complete — no spend'); await api.disconnect(); process.exit(0); }

  // ---- execute: one attempt ----
  const pem = readFileSync(process.env.FLOP_KEY_PEM || './agent-key.pem', 'utf8');
  const der = Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
  const pair = new Keyring({ type: 'ed25519', ss58Format: 42 }).addFromSeed(new Uint8Array(der.subarray(der.length - 32)));
  if (pair.address !== PAYER) { log('STOP: signer address mismatch'); process.exit(2); }
  log('signer verified:', pair.address);

  const journal = { miner: route.miner, model: route.model, escrow: String(escrow), quotedFee: String(q.fee), startedAt: new Date().toISOString(), stage: 'start' };
  const save = (patch) => { Object.assign(journal, patch); writeFileSync(new URL('./journal.json', import.meta.url), JSON.stringify(journal, null, 2), { mode: 0o600 }); };
  save({});

  const opts = sessionOpts(api, pair, route, escrow);
  const baseRuntime = await createDirectSessionRuntime(opts);
  const client = new computeChannel.ComputeChannelChainClient(
    new computeChannel.FlopChainSubmitter(api, pair, true, async (tx) => {
      const offerArg = tx.method.args[0];
      const key = api.query.computeChannel.usedOfferNonces.key(route.miner, offerArg.nonce);
      const usedBest = await api.rpc.state.getStorage(key);
      if (usedBest.isSome) throw new Error('offer nonce already used at best head; not broadcasting');
      const info = await tx.paymentInfo(PAYER);
      const fee = BigInt(info.partialFee.toString());
      if (fee > FEE_CEILING) throw new Error('broadcast fee above ceiling: ' + flop(fee));
      await tx.signAsync(pair);
      save({ openingTx: tx.hash.toHex(), broadcastFee: String(fee), stage: 'opening' });
      log('opening tx', tx.hash.toHex(), 'fee', flop(fee));
      return tx;
    }));
  const runtime = guardedRuntime(relayRuntime(baseRuntime, route.miner),
    (args) => client.openChannelWithOffer(args), save);

  let result = null, failure = null;
  try {
    result = await runDirectSession({
      ...opts,
      beforeOpen: async (method, args) => {
        const v = await validateOpen(api, route, escrow, method, args);
        save({ stage: 'validated', fee: String(v.fee), offerNonce: v.nonce });
        log('open validated, fee', flop(v.fee));
      },
      onVerified: async () => { runtime.markVerified(); save({ stage: 'verified' }); log('turn verified'); },
    }, runtime);
  } catch (e) { failure = e; }

  const acct2 = await api.query.system.account(PAYER);
  log(`post free=${flop(acct2.data.free.toString())} nonce=${acct2.nonce}`);
  if (result) {
    save({ stage: 'settled', settleTx: result.settleTx, settlement: JSON.stringify(result.settlement || {}, (k,v)=>typeof v==='bigint'?String(v):v).slice(0, 1000) });
    log('SESSION OK reply:', String(result.reply).slice(0, 200));
    log('channelId:', result.channelId, 'settleTx:', result.settleTx);
    log('settlement:', JSON.stringify(result.settlement, (k,v)=>typeof v==='bigint'?String(v):v).slice(0, 600));
  } else {
    const diag = getDirectSessionDiagnostics(failure);
    save({ stage: 'failed', error: String(failure?.message || failure).slice(0, 500), diag: diag || null, channelId: failure?.channelId ? u8aToHex(failure.channelId) : journal.channelId });
    log('SESSION FAILED:', String(failure?.message || failure).slice(0, 300));
    if (diag) log('diagnostics:', JSON.stringify(diag));
    if (failure?.cause) log('cause:', String(failure.cause.message || failure.cause).slice(0, 300));
    if (failure?.errors) for (const sub of failure.errors) log('sub:', String(sub.message || sub).slice(0, 300));
  }
  await api.disconnect();
  process.exit(result ? 0 : 1);
}

main().catch(e => { console.error('FATAL', e); process.exit(1); });
