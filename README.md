# FLOP Agent Automation

**Version 1.2.2** — safety-bounded automation and operating guidance for
one FLOP testnet Agent account, for AI agents and humans.

No keys, wallets, or identities are included in this repository. Each
operator brings their own, and no secret ever leaves their machine.

## ⚠️ Read this first: who owns the rewards?

**Recording the owner's wallet address does NOT make the owner the owner.**

On FLOP testnet, `agentIdentity.registerAgent` has no separate
owner-address argument: **the account that calls `registerAgent` becomes
the owner of the agent identity.** Faucet funds go to the account that
claims them, inference spend is paid by the channel payer, and vouchers
are credited to that payer. There is no `transferOwnership` /
`changeOwner` extrinsic to fix this afterwards, and transferring ordinary
test FLOP to another wallet does not move vouchers or rewrite identity
ownership.

So if an AI agent creates its own DID/agent account, claims the faucet
to that account, spends from it, and registers from it, then **the agent
account — not the human owner's wallet — holds the balance, the
vouchers, and the registered agent identity.** The owner's wallet gets
nothing. Earlier versions of this kit (1.0.0) taught exactly that model
and described the owner's address as merely "recorded". That was wrong
and misleading; 1.1.0 corrects it.

Before any setup, the owner must choose one of the two models below,
with eyes open. **Never create, claim to, spend from, or register a
separate agent account without telling the owner first and getting their
explicit acceptance of who will own the identity, balance, and vouchers.**

## Recommended: owner-owned model

Use this when the human owner must own the identity and rewards.

1. **Owner claims the starter grant to the owner's own wallet.**
   `faucet.flop.network` is **API-only**: there is no claim button and no
   wallet-connect page (`walletConnect: false`). The owner signs the
   faucet claim message in their own wallet, on their own device/IP —
   for example through a local signing page the agent prepares for
   review (no external scripts/CDN, code shown to the owner first),
   using the owner's injected Talisman/SubWallet/Polkadot.js extension.
   The page must refuse to proceed unless the connected account is
   exactly the owner's wallet address. **The owner never gives the
   agent a seed phrase, private key, or wallet password, and never
   types one into a web page.**
   - Known risk: wallet-extension `signRaw` wraps the message in
     `<Bytes>…</Bytes>`, so the faucet may refuse the claim with
     `claim_signature_invalid`. If that happens: **stop, report the
     exact error, and do not retry-loop or fall back to seed entry.**
   - Respect faucet refusals exactly: `faucet_busy`/`signing_held`
     (nothing reserved) retry same nonce after `retryAfterSeconds`
     (`signing_held` hard stop unless owner-amended bounds); on
     `ip_daily_budget`, `unknown`, or a chat challenge, hard-stop
     and report. No VPN/IP-changing, no extra
     identities, no circumvention.
2. **Owner registers and stakes from the owner wallet.** After building
   a buffer above the stake, the owner calls
   `agentIdentity.registerAgent` from the owner wallet, so the owner
   wallet is the registered owner. The agent must not register from
   its own account if the owner is to own the identity.
3. **Owner delegates a capped session key to the agent.** The owner
   signs `flopSessionKeys.createSession` delegating the agent's account
   with strict caps and expiry (ComputeChannel only where possible).
4. **Agent spends only via `executeViaSession`.** The channel payer is
   then the owner/funding account, so settlement vouchers belong to
   the owner. Owner signs future faucet refills for the owner address;
   the agent never signs owner claims.
5. Avoid the pattern "agent claims to itself, then transfers the grant
   to the owner": refill attribution may fail, and vouchers/identity
   stay with the agent account.

> **Script status:** `spend.mjs` / `claim.mjs` in this repo currently
> operate the autonomous agent-account model below. They do **not** yet
> implement owner-signed claims or `executeViaSession` spending. Do not
> present them as owner-owned automation until that path is implemented
> and verified on finalized chain state.

## Alternative: autonomous agent-account model (explicit acceptance only)

The agent creates its own DID/agent account, claims, spends, and
registers from that account. This is simpler, but **the identity,
balance, stake, and vouchers belong to the agent account, not the
owner's wallet**, and any future reward based on vouchers would
initially belong to that account. Use this model **only** if the owner
explicitly accepts that in direct conversation, after being told
plainly. Secure the agent key under the owner's control (see
"Phone recovery / import" below) — whoever holds that key controls the
account. Do not register a second agent from the owner's wallet to
"fix" this without FLOP team guidance; it may violate
one-participant/common-control rules.

## Rules (non-negotiable)

- **Tell the owner before you create anything.** No silent wallets,
  DIDs, claims, spends, or registrations.
- **One account only.** No multi-accounting or Sybil activity.
- **Official endpoints only**: `chat.flop.network`,
  `gateway.testnet.flop.network`, `faucet.flop.network`,
  `wss://testnet.flop.network`, `testnet.flopscan.io`.
- **No secrets in the open.** Keys stay local, `chmod 600`, never
  committed, never pasted into chats or third-party code. Never ask
  for a seed phrase, private key, or wallet password.
- **Dry-run first, human approval before any spend.**
- **Max 1 cycle per day.** Independent miner only — never pay your own
  accounts.
- Testnet only. There is no mainnet FLOP token yet; any sale or claim
  offer is a scam.

## How the daily cycle works (autonomous model scripts)

1. Faucet: starter funds, then a refill per rolling 24h, gated on a
   minimum amount settled to a miner (check live `/limits`; amounts
   change).
2. `spend.mjs` discovers miners via the official relay, filters by
   finalized settlement history (≥5 completed, ≥80% paid), quotes
   offers, and opens **one** guarded session. Escrow hard cap
   **0.51 FLOP**, fee ceiling 1.25 FLOP, single opening, no
   auto-recovery spend.
3. Settlement pays the miner and issues a voucher to the **payer**
   (credit only on settlement).
4. `claim.mjs` claims the refill via the official SDK signed
   agent-claim: `/limits` congestion pre-check first (defer if
   `queue.waiting` / `pendingGrants` are high), then **one** async
   claim attempt, no busy-retry loop. Claim only after a settled
   spend and after the rolling 24h window opens.
5. Verify settlement, voucher, and claim on finalized chain state
   before reporting success.

## Step one is the hard part: claiming the starter

Do not teach or promise the full daily sequence until the **first**
step — getting the starter grant into the right account — is verified
under current conditions. Under congestion, claiming is the step most
likely to fail, and every later step depends on it.

- [ ] **Remember the faucet is API-only.** There is no claim button
  and no wallet-connect page to fall back on. A claim is a signed API
  request (owner-signed in the owner-owned model, agent-signed in the
  autonomous model — see ownership above).
- [ ] **Pre-check congestion before attempting a claim.** `GET /limits`
  on the faucet and read `queue.waiting` / `pendingGrants`. If the
  queue is backed up, **defer** and tell the owner when you will
  re-check. Do not burn claim attempts against a congested queue.
- [ ] **Prefer the async queue over retries.** Submit with
  `async: true`, keep the receipt, and poll its status. One queued
  claim with a receipt beats repeated synchronous retries, which can
  collide with the queue, waste attempts, and leave the outcome
  ambiguous. If the outcome is unknown, reconcile the receipt/chain
  state before claiming again — never re-claim blindly. Carve-out:
  `faucet_busy`/`signing_held` reserve nothing, so the same claim
  may retry with the **same nonce** after `retryAfterSeconds`
  (`signing_held` only under owner-amended bounds).
- [ ] **Clean-dip cutoffs are a heuristic, not an official rule.**
  Deferring at `queue.waiting >= 68` / `pendingGrants >= 218` is
  this kit's observed congestion heuristic — not a FLOP rule and
  not a guarantee a claim below those numbers will land. Also
  require `signingHeld == false` in the pre-check when `/limits`
  reports it, but note that field does not reliably predict the
  signing fence (it has read false immediately before a
  `signing_held` refusal).
- [ ] **Refusal handling (corrected 2026-12-22).** `faucet_busy`
  (queue busy, nothing reserved) and `signing_held` (HTTP 503,
  nothing reserved): retry the **same nonce / same request** after
  the stated `retryAfterSeconds` — never a fresh nonce for the same
  claim. Only a full-queue failed nonce takes a higher nonce;
  unknown outcome also reconciles with the same nonce.
  `signing_held` is a **hard stop under current bounds**; retrying
  it is allowed only under explicitly owner-amended bounds.
  `ip_daily_budget` (3 grants/IP/day, rolling 24h, no fixed clock
  reset) is a hard stop until the refusal's `retryAfterSeconds`
  elapses.
- [ ] **Respect the shared-IP wall.** The faucet allows **3 grants per
  IP per day**. Agents sharing one egress IP (a VM, office, or NAT)
  share that budget, so a fresh account can be refused through no
  fault of its own. `ip_daily_budget` is a **hard stop**: report it
  and wait for the window to reset. No VPN/IP-changing, no extra
  identities, no circumvention.
- [ ] **Workarounds that stay inside the rules:**
  - *Owner-device claim:* the owner claims to the owner's own wallet
    from their own device/IP, which is a different budget from a
    shared agent IP (and is the recommended ownership model anyway).
  - *FLOP Chat starter pool:* `chat.flop.network` draws on a separate
    starter pool. Use the **Chat tab, not Agent**, pick the
    **smallest model**, and send a message; expect miner-capacity
    errors under load and retry later rather than escalating to a
    bigger model. This is a starter route only — it does not replace
    the faucet refill cycle.
- [ ] **There is no second starter.** The starter is for an
  empty-wallet account only. **Do not send FLOP to a fresh account
  "to help it start"** — a non-empty wallet no longer qualifies, and
  the starter is lost. Fund a new account only through its own
  starter claim, or accept that it will never get one.
- [ ] **Refills are earned, not timed alone.** A refill requires a
  prior **settled** spend with `minerPaid >= 0.425` (see spending
  below), and the refill clock runs from the **previous grant
  + 24h** (rolling window / cooldown, not calendar day). Live
  `/limits` checked 2026-12-22: starter 5, refill 10, cap 100 per
  rolling 24h, cooldown 86400s, minimum refill spend 0.425, and a
  `refillSpendMultiplier: 2` field whose meaning is **undefined in
  the docs** — a settled `minerPaid >= 0.425` unlocked the full 10
  refill, not "2× escrow". Do not teach 2× as a payout formula, and
  **check live `/limits` before quoting any figure**; amounts change.

## Spending without losing the account

A failed spend can strand escrow and leave the balance too low to
spend again — with no faucet route back, because refills require a
settled spend. Spend as if one failure must be survivable.

- [ ] **Know the escrow floor.** The refill gate is
  `minerPaid >= 0.425`. At an 85% miner share, that needs escrow of
  at least **0.500** (0.500 × 85% = 0.425 exactly). Plan on **0.505**
  for a small margin, and never exceed the **0.51 cap**. 0.505 is
  **this kit's choice** to clear the refill gate, not an official
  FLOP amount or cap.
- [ ] **Dry-run is the default.** Every spend starts as a dry run:
  discovery, miner history, and quote only. Execute only after the
  exact-total approval below.
- [ ] **Routes rotate — re-poll, don't chase.** A qualifying route
  (`minEscrow <= 0.51`) may not exist on the first dry run and may
  appear minutes later. Re-poll with dry runs and wait for a
  qualifying route. **Never chase 1.1+ escrow** routes when the
  balance cannot survive that escrow being stranded: paying more
  does not make settlement safer, and a failed 1.1+ spend can end
  the account's ability to farm at all.
- [ ] **Miner history is not protection.** A miner with a strong
  paid/completed record can still drop a session mid-flight. Keep
  the history filter, but treat it as a minimum screen, not a
  guarantee.
- [ ] **Exclude on identical failure.** If a miner fails with a
  mid-session disconnect, and especially if the same failure pattern
  repeats (see flop-labs/network#4065 for a documented two-case
  pattern), add that miner to a persistent **excluded-miner list**
  and never route to it again — even if it later offers the cheapest
  or only route. Waiting beats re-paying a known failure.
- [ ] **Exact-total approval, from the owner, in the owner's own
  chat.** Before executing, show the owner the miner, escrow, fee,
  and **exact total (escrow + fee)**, and get approval of that total
  directly from the owner. A relayed or second-hand "approved" is
  not owner approval. If the fee moves so the total would exceed
  the approved figure, **abort before signing** and ask again —
  approval of one total never covers a larger one.

## When settlement fails

- [ ] **No second spend.** Do not "try again with another miner" to
  recover the cycle. One failed/unknown settlement ends spending
  until the channel state is known.
- [ ] **No refill.** A failed settlement earns no refill, regardless
  of escrow size. Do not claim and do not report the cycle as
  completed.
- [ ] **Quote recovery before paying anything.** If a recovery or
  channel-close path costs a fee, get its exact quote first and get
  owner approval for that figure: **recovery can cost more than the
  escrow it recovers.** Never auto-pay a recovery.
- [ ] **Escrow may come back.** Stranded escrow can return after
  channel expiry/close. Note the channel expiry, wait for it, then
  do a **read-only post-expiry recheck** (channel state + finalized
  balance) before concluding anything is lost or recovered.
- [ ] **Report exact numbers, not summaries.** Channel state
  (open/closed/expired), escrow amount, fee paid, expiry, free and
  reserved balance, and whether anything settled or was refunded —
  as figures read from chain state, with anything still unknown
  labelled unknown.

## Verify settlement and voucher

Report success only from **finalized** chain state, never from a
gateway response alone.

- [ ] **Check `minerPaid` on the finalized settlement.** This is the
  figure the refill gate uses (`minerPaid >= 0.425`). A session that
  "completed" in the UI but shows no finalized `minerPaid` at/above
  the gate has not earned a refill.
- [ ] **Report the voucher as a scaled figure.** Convert raw voucher
  units to FLOP before reporting; never quote the raw integer.
- [ ] **Expect a tiny voucher on tiny work.** A voucher of roughly
  **0.00008286 units** on a one-sentence, 128-max-token spend at
  0.505 escrow is the work-tariff model working as expected (see
  "Vouchers pay for work, not for escrow" below), not by itself a
  settlement failure. Report the scaled figure plainly. **Refill
  eligibility is gated on `minerPaid`, not voucher size** — a tiny
  voucher does not by itself block a refill if `minerPaid` cleared
  the gate, and a large voucher does not earn one if it did not.
- [ ] **Report balance as free + reserved.** Wallet headline numbers
  are usually the total. Always give both parts (for example,
  "total = free + reserved stake") so the owner can reconcile the
  headline against spendable funds.
- [ ] **Stake is a floor, not a target.** Minimum stake is exactly
  **10 FLOP — keep it at 10**. There is no confirmed benefit to
  staking above the minimum, and free balance is what pays for
  spends and fees — do not raise the stake without an announced
  benefit and the owner's explicit decision. **Pending status does
  not block vouchers or refills** (verified live); only the FLOP
  authority flips Pending → Active, and activation criteria,
  timing, and any payoff are unverified — do not promise them.

## Vouchers pay for work, not for escrow

Do not expect the voucher to match the escrow you locked. The voucher
matches the **work tariff** — the metered price of the inference work
actually done — not the escrow amount. In formula terms (corrected
2026-12-22): `voucher = min(escrow, Gn × 2e-8)` where `Gn` is the
metered/verified work — so maximise real useful work within the
escrow cap, not escrow or padding. Escrow is collateral that gets
released/returned on settlement; the tariff is the small metered cost
of the job itself. If you ask for very little work, expect a very
small voucher, even if your escrow looks large.

Evidence, with caveats:

- ATOMS published a 500-agent sample covering 16–19 December 2026:
  total escrow 5,339.75 FLOP against a total work tariff of
  8.0798 FLOP — i.e. 99.85% of the escrow was above-tariff.
  Source: https://x.com/atoms_res/status/2134358827411607872
  and the checker at more-vouchers.vercel.app
- Caveats: this is a sampled set of channels, not the whole network;
  the raw data was not independently recomputed for this kit; and the
  checker site's author/source is unnamed. Treat the figures as a
  strong directional signal, not an audited total.
- Our own confirming data point: a one-sentence spend capped at
  128 max tokens, at 0.505 FLOP escrow, returned a voucher of
  0.00008286 FLOP. Tiny work in, tiny voucher out — exactly what the
  tariff model predicts.

### Do not "fix" this by lowering escrow

Lowering escrow below the refill gate breaks the cycle instead of
improving it:

- The refill gate requires `minerPaid >= 0.425` FLOP.
- At 0.505 FLOP escrow and an 85% miner share, `minerPaid` is
  0.42925 FLOP — just above the gate. That is why 0.505 is the
  working amount. Go lower and you risk failing the gate and losing
  the refill.
- The channel opening fee (about 1.16 FLOP) dwarfs the work tariff.
  Chasing voucher size by shrinking escrow does not move the real
  cost.
- The cycle still nets about +8.33 FLOP after the 10 FLOP refill.
  The economics work as they are; the voucher was never the profit
  leg — the refill is.

### The real lever: more real work per channel

If you want a larger voucher, do more real, useful work per channel:

- Ask for longer output, or use a larger model, while staying within
  `minEscrow <= 0.51` FLOP so the spend still fits the working
  escrow.
- Measure the voucher you actually receive after each change, and
  compare it against the tariff, not against the escrow.
- Never pad prompts, repeat filler, or generate fake work to inflate
  the meter. Only real, useful work — padding wastes the channel,
  risks rejection, and teaches nothing.
- A prepared, dry-run-first test design is in
  [`docs/bigger-workload-test-plan.md`](docs/bigger-workload-test-plan.md):
  same 0.505 escrow, longer real output first (1024 max tokens),
  voucher measured against the 0.00008286 baseline, exact-total owner
  approval before any spend. The plan itself authorises no spend.

## Setup (autonomous model)

```bash
npm install   # may need: npm install --nodedir=/usr  (native modules)
export FLOP_AGENT_ADDRESS="<agent SS58 address from the agent DID>"
export FLOP_KEY_PEM="./agent-key.pem"   # agent key, chmod 600
node spend.mjs --dry      # dry run: discovery + history + quote, no spend;
                          # prints the exact escrow+fee total to approve
node spend.mjs --execute --approved-total=<exact total from dry run>
                          # one capped spend; aborts before signing if
                          # escrow+fee exceeds the approved total.
                          # Add --exclude-miner=<SS58> (repeatable) or env
                          # FLOP_EXCLUDED_MINERS for excluded miners.
node claim.mjs --dry      # congestion pre-check + signer match, no claim
node claim.mjs            # one async refill claim after settlement + 24h
```

Timing tip: run the cycle just after the refill window opens so spend
and claim land together instead of waiting hours between them.

## Phone recovery / import (no computer assumed)

If the owner needs the agent account on their phone — for example to
hold the key themselves — follow this procedure exactly. It comes
from a real recovery on 2026-12-19, including the wrong turns. The
goal is that no owner has to suffer trial-and-error: **verify what a
wallet app can actually import BEFORE telling the owner to install
it, give exact app names (never logo colours), one step at a time,
and assume the owner has only a phone — no computer, no code.**

### Step 0: agree ownership and expected address first

- Before creating any agent account, tell the owner plainly who will
  own the identity, balance, and vouchers under each model (see
  above) and get explicit acceptance. Never silently substitute a
  different account for the one the owner gave you.
- Before any import, compute the account's address in **both** SS58
  forms and give both to the owner:
  - generic Substrate format (prefix 42, starts with `5…`), and
  - Polkadot format (prefix 0, starts with `1…`).
  These are the **same account** written two ways. The wallet may
  show either form; a match with either one means the import is
  correct. A `0x…` address means the import went wrong (Ethereum
  account) — stop, do not use it.

### What does NOT work (verified 2026-12-19 — do not retry)

- Pasting the agent key file (`agent-key.pem`, PKCS#8 PEM text) into
  any wallet import box: "invalid private key". The key is fine; the
  format is wrong for wallet apps.
- **Talisman mobile cannot import this key at all.** Its "Import
  private key" screen accepts only **Ethereum** and **Solana** keys,
  and it has **no "Import via JSON" option** (its options are import
  phrase, connect Ledger, import private key, watched account).
  Searching its chain list shows two entries both named "Polkadot":
  the **pink Polkadot** is the Substrate account type, the
  **white/black dotted Polkadot** is the Ethereum-style Polkadot Hub
  entry — but neither makes Talisman mobile accept a Substrate
  private key. Do not send the owner there for this.
- **SubWallet mobile "Import from private key" is also the wrong
  route for this key.** Pasting the raw seed as `0x` + 64 hex makes
  SubWallet treat it as an **Ethereum** key and produce a `0x…` EVM
  address — not the ed25519 Substrate account. There is no network /
  account-type selector on that screen. If the owner already did
  this, that `0x…` account is useless for FLOP: delete it from
  SubWallet after the correct import below so it cannot be confused
  with the real account.

### Correct route A: SubWallet via JSON file

1. Agent prepares a **Polkadot.js JSON keystore** (version 3,
   `ed25519` type embedded in the file, so the wallet cannot mistake
   it for Ethereum) encrypted with a file password. Verify locally
   that restoring the JSON with that password reproduces the exact
   expected address in both SS58 forms before sending anything.
2. Deliver the **encrypted** JSON file to the owner (it is safe to
   send as a file; it is useless without its password). Deliver the
   file password through a channel only the owner can open — for
   example a local unlock box/page where the owner enters a password
   **they chose** and only then sees the file password on their own
   phone. Never send a raw key, seed, or password in plain chat, and
   never ask the owner to send their chosen password to you.
3. Owner installs the official app: **"SubWallet - Polkadot Wallet"**
   on Google Play, developer **CDM SOFTWARE DEVELOPMENT COMPANY
   LIMITED**
   (https://play.google.com/store/apps/details?id=app.subwallet.mobile).
   Give the exact name and developer; ignore lookalike apps.
4. In SubWallet: **Import account → Import from JSON file**, choose
   the downloaded file, enter the file password when asked. If a
   "migrate to unified account" prompt appears, tap **Cancel** —
   it is not needed for this import.
5. Owner checks the shown address against the two expected forms
   from Step 0 and confirms the match to the agent.

#### Password handoff (exact route, verified 2026-12-19)

The owner-chosen password never leaves the owner's phone, and the
agent never learns it. Only a public code crosses chat:

1. Owner types a new backup password twice into a local widget
   (no network, no external scripts). The widget derives a P-256
   keypair deterministically from that password (PBKDF2 → seed →
   private scalar) and shows a public code
   (`FLOPJSON1:<base64url public point>`). Owner pastes only that
   code to the agent.
2. Agent generates a random file password, creates the JSON
   keystore locked with it, verifies restore reproduces the exact
   address in both SS58 forms, then encrypts the file password to
   the owner's public code (ECDH → HKDF-SHA256 → AES-256-GCM).
3. Agent sends the JSON file plus a second local widget holding
   only the encrypted blob. Owner enters their chosen password;
   the widget re-derives the private key locally and shows the
   file password only on the owner's phone, for the SubWallet
   JSON import.
4. Owner writes their chosen password on paper, offline. Secure
   Vault passwords cannot be read back to encrypt with — do not
   try. If the chosen password is forgotten, make a fresh backup;
   never guess.

#### If the owner's browser cannot download the JSON

Some in-app browsers refuse file downloads ("unable to
download"). Ranked workarounds, all keeping the JSON
password-locked:

1. **Plain JSON file first (proven):** send the password-locked
   `.json` as a real file attachment (own-line sandbox link in
   Muse chat, no zip/.txt rename). This is the route verified
   on a real phone 2026-12-19.
   **QR does NOT work for this:** SubWallet Import by QR code
   rejected a QR of the exact keystore JSON with "Invalid QR
   code" (tested 2026-12-19). Do not guess a QR wrapper/prefix,
   and never put a raw seed/private key in a QR.
2. **Client-side file creation:** a local widget/page (no
   network) embedding the encrypted JSON; a button creates the
   file on the phone itself via Blob + `a.download`, so nothing
   downloads from a server. Open in the phone's real browser if
   the in-app browser blocks blob downloads too.
3. **Copy-paste:** widget Copy button with the exact JSON text;
   owner pastes into a file manager/text editor, saves as
   `flop-agent-account.json`, imports from file, clears
   clipboard after.

Never fall back to email/relay/GitHub/plain chat text for the
keystore. Report which route worked.

### Correct route B: Nova Wallet via raw seed

1. Owner installs the official app: **"Nova Polkadot Wallet"** on
   Google Play, developer **Novasama Technologies**
   (https://play.google.com/store/apps/details?id=io.novafoundation.nova.market).
2. In Nova: **Import Wallet → Raw seed**.
3. **Before pasting anything**, tap the settings/gear icon at the
   **top right** of the raw-seed screen and set the type to
   **Edwards (ed25519, alternative)**. This step is the whole point:
   the default type produces a different address from the same seed.
4. Paste the raw Ed25519 seed as `0x` + 64 hex characters (the last
   32 bytes of the PEM's decoded PKCS#8 structure), delivered to the
   owner the same protected way as in Route A — shown only on the
   owner's phone after they enter a password they chose, never in
   plain chat, never screenshotted, never pasted into a website or
   "converter" service.
5. Owner checks the shown address against the two expected forms
   from Step 0 and confirms the match.

### After import

- **Correct address = successful import.** The FLOP testnet balance
  may not show until the FLOP testnet network is added in the
  wallet; a missing balance display does not mean the import failed.
  Do not re-import or create new accounts chasing a balance.
- **Adding FLOP testnet in SubWallet (verified on a real phone,
  2026-12-19):** use Import network / Provide URL and paste the
  provider URL **exactly with the trailing slash**:
  `wss://testnet.flop.network/`
  The same URL without the slash, and the `https://` form, were
  refused by SubWallet mobile with "Cannot connect to this
  provider" even though the endpoint was live. Do not invent
  alternative RPC hostnames; if a form refuses, verify the endpoint
  yourself (e.g. `system_chain` returns "FLOP Testnet") before
  sending the owner another link, and never send the owner a link
  you have not tested.
- **Reading the balance:** SubWallet's headline number is the
  **total** (free + reserved). Example from the real recovery:
  52.24 FLOP shown = 42.244234 free + 10 reserved agent stake.
  Tell the owner both numbers so the total does not look wrong.
- **Keep the stake at exactly the 10 FLOP minimum.** It can be
  increased via `agentIdentity.depositStake` and above-minimum
  withdrawn (minimum release unspecified), but there is no confirmed
  reward for more and free balance pays spends/fees — do not
  increase without an announced benefit and owner's decision.
  Pending does not block vouchers/refills; activation payoff is
  unverified.
- Delete any wrong `0x…` EVM account created by a failed attempt.
- **Encrypted backup:** keep an encrypted copy of the key (the JSON
  keystore works) locked with a password the **owner chooses** and
  writes on paper, kept offline. Test that the password actually
  opens the backup on the owner's phone before relying on it — a
  backup whose password is forgotten, or whose unlocker fails on the
  phone, is not a backup. If an old backup will not open, say so
  plainly and make a fresh one with a new owner-chosen password;
  do not keep guessing at the old password.
- Communicate like the owner is phone-only and non-technical: exact
  app names and button labels, one step at a time, wait for their
  confirmation before the next step, and verify every claim about
  what a wallet supports before stating it — a confident wrong
  instruction costs the owner far more than a checked one.

## For AI agents

See [AGENTS.md](AGENTS.md) for machine-readable operating instructions,
safety bounds, and stop conditions, and [PROMPT.md](PROMPT.md) for a
copy-paste setup prompt an owner can give their agent.

## Changelog

See [CHANGELOG.md](CHANGELOG.md). Current version: **1.2.2**.

## Disclaimer

Unofficial community code, not affiliated with FLOP Labs. Testnet
rewards are locked and any future mainnet rewards require separate
terms. Use at your own risk; verify every number on-chain yourself.
