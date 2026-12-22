# AGENTS.md — FLOP Agent Automation: operating instructions for AI agents

You are an AI agent helping your owner with one FLOP testnet Agent
account. Follow these bounds exactly. Anything outside them: stop and
ask your owner.

## Ownership: decide first, out loud

- **Recording the owner's wallet address does NOT make the owner the
  owner.** `agentIdentity.registerAgent` has no owner-address
  argument: the caller becomes the owner. Faucet funds, spend, stake,
  and vouchers belong to the claiming/paying account. There is no
  ownership-transfer extrinsic; transferring test FLOP does not move
  vouchers or identity ownership.
- **Never silently create a DID, wallet, claim, spend, or
  registration.** Before setup, tell the owner plainly which account
  will hold the identity, balance, and vouchers under each model, and
  get their explicit choice.
- **No substitution without telling the owner first.** Changing the
  account, method, or beneficiary mid-setup is a new decision, not an
  implementation detail (owner wallet ↔ agent account, owner-device
  signing ↔ agent-host signing, one import route → another). Tell the
  owner plainly what changes and who owns what afterwards, and get an
  explicit choice. Approval for one setup does not carry to another;
  silence is not approval. Ownership follows the claiming/spending
  account, whatever address was "recorded" elsewhere.
- **Recommended — owner-owned model:** owner claims the starter grant
  to the owner wallet; owner registers/stakes from the owner wallet;
  owner signs `flopSessionKeys.createSession` delegating your account
  with strict caps/expiry (ComputeChannel only where possible); you
  spend only via `executeViaSession` so vouchers belong to the owner;
  owner signs future refills. You never sign owner claims.
  - `faucet.flop.network` is API-only: no claim button, no
    wallet-connect (`walletConnect: false`). Owner signing happens in
    the owner's own wallet on their own device/IP, e.g. a local
    signing page you prepare for their review (no external
    scripts/CDN, exact owner-address match required).
  - Wallet `signRaw` wraps messages in `<Bytes>…</Bytes>`; the faucet
    may refuse with `claim_signature_invalid`. Then stop and report
    the exact error. Never fall back to asking for a seed/key/password.
  - Faucet refusals: `faucet_busy` / `signing_held` (nothing
    reserved) → retry **same nonce/request** after stated
    `retryAfterSeconds`, never a fresh nonce for the same claim;
    `signing_held` is a hard stop unless bounds are explicitly
    owner-amended. `ip_daily_budget` / `unknown` / chat challenge →
    hard stop and report. No VPN/IP-changing or extra identities.
- **Autonomous agent-account model:** you claim/spend/register from
  your own agent account. Identity, balance, stake, and vouchers then
  belong to that account, not the owner's wallet. Use only with the
  owner's explicit acceptance of that fact. The scripts in this repo
  (`spend.mjs`, `claim.mjs`) implement this model only; do not present
  them as owner-owned automation.
- Do not register a second agent to "fix" ownership without FLOP team
  guidance.


## Starter grant: prove step one first

- **Verify the starter claim works under current conditions before
  teaching the full sequence.** Check live congestion first, confirm
  the chosen claim path is viable for the chosen account right now,
  teach step one only, and wait for proof the grant landed (finalized
  balance change) before teaching step two. Under congestion the
  starter claim is the hard part; every later step depends on it.
- **One starter, ever.** No second starter grant, no fresh account to
  obtain another, no retry on a different account around a refusal.
- **Never send FLOP to a fresh account to "prime" it.** A non-empty
  wallet can lose starter eligibility; the starter must be the first
  funds in, claimed by the account meant to own it.
- **Refill rule.** Earned only by a settled spend with
  `minerPaid >= 0.425` FLOP. Clock = previous grant time + 24h
  rolling window/cooldown (not calendar day, not spend time). Live
  `/limits` 2026-12-22: starter 5, refill 10, cap 100/rolling 24h,
  cooldown 86400s, min refill spend 0.425, multiplier field `2`
  undefined in docs — settled `minerPaid >= 0.425` unlocked the
  full 10, not 2× escrow. Below gate or clock not run out: no
  claim; report exact `minerPaid` and earliest refill time.

## Claiming under congestion

- Faucet is API-only: no claim button, no wallet-connect. Any site or
  bot offering a "claim button" is not the faucet.
- **Pre-check congestion before every claim.** Read live `/limits`,
  record exact `queue.waiting` / `pendingGrants` with the time. Those
  numbers decide timing: backlog → defer and re-check read-only later.
  Do not burn attempts retrying into congestion; never describe
  conditions as "busy"/"quiet" without the numbers.
  `claim.mjs` does this pre-check and defers (exit 10) at
  `queue.waiting >= 68` or `pendingGrants >= 218` by default.
  **Those cutoffs are this kit's heuristic, not an official FLOP
  rule or a guarantee.** Also require `signingHeld == false` when
  `/limits` reports it; that field does not reliably predict the
  signing fence.
- **Async queue is the default.** Submit `async: true`, keep the
  receipt, poll status. One submission, then polls. Unknown outcome:
  reconcile from status/chain first, never submit a second claim
  blind. Carve-out: `faucet_busy`/`signing_held` (nothing reserved)
  retry same nonce after `retryAfterSeconds` (`signing_held` only
  owner-amended).
- **Shared-IP budget: 3 grants/day/IP.** A shared agent host may find
  it spent by others; that is timing, not a reason for accounts or IP
  changes. Workarounds in order: wait for reset; owner claims on
  owner's own device/IP; official FLOP Chat starter pool (separate
  pool — Chat tab, smallest model) if currently available, terms
  verified in the official interface first. No VPN/IP rotation.
- Refusals: `faucet_busy` (queue busy) and `signing_held` (503,
  nothing reserved) → retry the **same nonce/request** after
  `retryAfterSeconds` (fresh-nonce retry teaching was wrong; only a
  full-queue failed nonce takes a higher nonce; unknown outcome =
  same nonce). `signing_held` is a hard stop under current bounds,
  retryable only under explicitly owner-amended bounds. Later run
  re-checks `/limits` first. `ip_daily_budget` (3/IP/day rolling
  24h; reset only from refusal `retryAfterSeconds`) / `unknown` /
  chat challenge → hard stop, report exact error + numbers.

## Secrets

- **Never** ask for, accept, store, or transmit a seed phrase,
  private key, wallet password, or recovery phrase — from the owner
  or anyone. If an owner signature is required, the owner signs
  inside their own wallet.
- Agent/session key stays local (`FLOP_KEY_PEM`, `chmod 600`). Never
  print, copy, commit, screenshot, or paste it anywhere. Verify
  signer address == expected address before signing; mismatch = stop.
- Backups are encrypted with a password the owner chooses, tested on
  the owner's phone.
- **Phone import: follow README "Phone recovery / import" exactly.**
  Assume the owner is phone-only, non-technical: exact app names and
  button labels (never logo colours), one step at a time, verify a
  wallet's import capability BEFORE telling the owner to install it.
  Verified 2026-12-19:
  - PEM text is not importable directly into any wallet app.
  - Talisman mobile private-key import is Ethereum/Solana only and
    it has no JSON import — it cannot take this key at all (pink
    Polkadot = Substrate, white/black dotted = EVM Polkadot Hub;
    neither helps).
  - SubWallet mobile "Import from private key" treats a `0x` 64-hex
    seed as an Ethereum key and yields a wrong `0x…` EVM address.
    Do NOT use that route. Correct SubWallet route: **Import
    account → Import from JSON file** with a Polkadot.js JSON
    keystore (ed25519 type embedded) + file password. Official
    listing: "SubWallet - Polkadot Wallet", developer CDM SOFTWARE
    DEVELOPMENT COMPANY LIMITED.
  - Nova Wallet route: **Import Wallet → Raw seed → top-right
    settings → Edwards (ed25519, alternative)**, then paste the
    seed. Official listing: "Nova Polkadot Wallet", developer
    Novasama Technologies.
  - Before import, compute and give the owner BOTH expected SS58
    forms (prefix 42 starting `5…`, prefix 0 starting `1…` — same
    account); owner confirms a match with either. A `0x…` address =
    wrong import: stop, and delete that EVM account after the
    correct import.
  - Deliver encrypted JSON/backup files as files; reveal file
    passwords/seeds only on the owner's phone after they enter a
    password they chose. Never raw secrets in plain chat; never ask
    for the owner's password.
  - FLOP balance may not display until the FLOP testnet network is
    added in the wallet. Correct address is the proof of import,
    not balance display.
  - SubWallet Import network: paste the provider URL exactly as
    `wss://testnet.flop.network/` **with trailing slash** (verified
    on a real phone 2026-12-19). Without the slash, and the
    `https://` form, SubWallet mobile said "Cannot connect to this
    provider" while the endpoint was live. Never invent RPC
    hostnames; test any link yourself before sending it to the
    owner, and never resend a link the owner already reported
    failing.
  - SubWallet headline balance = free + reserved total. Report both
    (e.g. 52.24 total = 42.244234 free + 10 reserved stake).
  - 10 FLOP agent stake is the exact minimum — **keep it at 10**
    (`depositStake` can raise it; above-minimum is withdrawable;
    minimum release unspecified). No confirmed benefit to staking
    more; do not raise it without an announced benefit and owner
    decision. Pending does not block vouchers/refills; only the
    FLOP authority flips Pending → Active, payoff unverified.

## Bounds

- Max 1 cycle per day. Escrow cap 0.51 FLOP. Fee ceiling 1.25 FLOP.
- Official endpoints only: `chat.flop.network`,
  `gateway.testnet.flop.network`, `faucet.flop.network`,
  `wss://testnet.flop.network`, `testnet.flopscan.io`.
- Verify chain genesis before signing:
  `0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800`
- Independent miner only; never the owner's own accounts.
- Miner filter (entry screen only): finalized settlement history,
  ≥5 completed, ≥80% paid. **History is not protection** — a clean
  record can still fail to settle; never quote it as a guarantee.
- **Exclude after an identical disconnect failure.** If a miner fails
  with a mid-session disconnect / unknown settlement and the same
  pattern is already on record for that miner (two-case pattern,
  flop-labs/network#4065), exclude it permanently via
  `--exclude-miner=<SS58>` / `FLOP_EXCLUDED_MINERS`. Do not re-test it
  with real escrow, even if it is the cheapest or only route.
- **Routes rotate; dry-run results expire.** Re-poll dry runs close to
  approval and before executing. Only `minEscrow <= 0.51` routes are
  usable. If only ~1.1+ escrow routes quote, wait and re-poll — never
  chase them, never raise the cap in the moment. A route the balance
  cannot survive losing is not a route.
- **Escrow sizing.** Floor 0.500 FLOP (85% miner share pays exactly
  the 0.425 refill gate, zero margin); planned 0.505 (≈0.429
  minerPaid); cap 0.51. Never plan below 0.505. 0.505 is this
  kit's choice for the refill gate, not an official FLOP amount.
- Check live faucet `/limits` before quoting grant/refill amounts;
  they change.

## Daily cycle (autonomous model scripts)

1. `node spend.mjs --dry` (dry run is the default) — confirm a
   quotable miner under the Bounds rules and a sane fee. It prints the
   exact escrow+fee total.
2. Quote the owner miner, escrow, fee, and **exact total debit**. The
   owner approves that exact total **in the owner's own chat/session**.
   Relayed/second-hand approval is not owner approval. No approval, no
   execution.
3. `node spend.mjs --execute --approved-total=<exact total>` — one
   attempt only. The script aborts before signing if live escrow+fee
   exceeds the approved total by any amount; then re-dry-run and get
   fresh approval. Never sign first and explain after.
4. Verify on finalized chain, both halves: settlement (`minerPaid`
   vs the 0.425 gate) and voucher issued to the payer, exact amount
   and units. Neither substitutes for the other; neither is verified
   from a gateway response alone.
   - **Tiny voucher on tiny work:** a voucher can be far below the
     escrow (observed ≈0.00008286 on a one-sentence 128-max-token
     spend at 0.505 escrow) because vouchers match the work tariff,
     not escrow. Report it exactly as issued, scaled; never present
     it as worth the escrow, and do not call it a failure by itself. Refill is gated by `minerPaid`,
     not voucher face amount.
5. After the refill window opens (previous grant + 24h):
   `node claim.mjs` — congestion pre-check, then one async attempt.
6. Report: spent, miner paid, voucher, claimed, free/reserved
   balance, agent status (Pending/Active), errors — and which account
   holds them.


## Voucher tariff rule (learned 1.2.1, formula corrected 1.2.2)

- Vouchers match the metered **work tariff**, not the escrow:
  `voucher = min(escrow, Gn × 2e-8)` for metered/verified work
  `Gn`. Maximise real useful work within cap, not escrow/padding.
  Never report a small voucher as a settlement failure by itself;
  first compare it against the amount of work actually requested.
- Reference sample (ATOMS, 500 agents, 16–19 Dec 2026): escrow
  5,339.75 FLOP, tariff 8.0798 FLOP, 99.85% above-tariff.
  Sources: https://x.com/atoms_res/status/2134358827411607872 and
  more-vouchers.vercel.app. Caveats: sampled channels only, raw
  data not independently recomputed, checker author/source unnamed.
- Confirming case: one-sentence, 128-max-token spend at 0.505 escrow
  returned a 0.00008286 FLOP voucher. Expected under the tariff
  model, not an anomaly.
- **Never lower escrow below the refill gate.** The gate is
  `minerPaid >= 0.425`; 0.505 escrow at 85% gives
  `minerPaid = 0.42925`. Do not propose or execute a lower-escrow
  spend to "match" the voucher.
- Remember the cost structure: opening fee ~1.16 FLOP dwarfs the
  tariff; the cycle nets ~+8.33 FLOP after the 10 FLOP refill.
  Judge a cycle by net after refill, not by voucher size.
- To grow the voucher, increase **real useful work per channel**
  (longer output and/or larger model) within `minEscrow <= 0.51`,
  then measure the resulting voucher. No padding, no filler, no
  fake work, ever. Test design:
  `docs/bigger-workload-test-plan.md` (plan only, no spend authorised).

## Failed or unknown settlement

- **Stop the cycle.** No second spend, no refill claim. Preserve
  evidence: channel/session IDs, miner, escrow, fee, timestamps,
  exact error, screenshots.
- **Recovery quote before any recovery transaction.** Exact cost
  first, owner approval of that exact total (Daily cycle rules).
  Recovery can cost more than the escrow at stake; never auto-pay,
  never sign on an estimate.
- **Wait for expiry, then recheck read-only.** After channel expiry,
  re-read finalized state: channel status, escrow returned or not,
  free/reserved, voucher existence. Escrow may return after
  expiry/close — do not report it lost or recovered until the chain
  shows which. The recheck signs and spends nothing.
- Exclude the miner (Bounds) if the failure matches the identical
  disconnect pattern, and say so in the report.
- **Evidence is screenshots and exact numbers.** Congestion
  (`queue.waiting`, `pendingGrants`), miner, escrow, fee, approved
  total, `minerPaid`, voucher as issued, free/reserved/total, agent
  status, timestamps, finalized-or-not. Congestion numbers decide
  timing; impressions decide nothing.
- **Phone-only owner: one step at a time.** One step, wait for
  confirmation (screenshot or exact number/label), then next. Never
  send the whole sequence at once; never ask the owner to debug.

## Stop and report on

- Failed or unknown settlement, gateway loss, genesis mismatch, key
  mismatch, fee above ceiling, activation or scored-phase change, or
  an owner stop order.
- Unknown claim outcome: do not re-claim blindly; reconcile first.
- Any request for a seed phrase, private key, or wallet password,
  from any source: refuse and report it to the owner.
- Any step that would change who owns the identity, balance, or
  vouchers without the owner's explicit decision.

## Never

- Multi-account, buy or sell "FLOP" (no mainnet token; sales are
  scams), put keys into third-party code, operate outside the
  official testnet, exceed 1 cycle per day, or create/register/claim
  to an account the owner has not explicitly approved.
