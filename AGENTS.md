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
  - Faucet refusals: `faucet_busy` → wait stated `retryAfterSeconds`;
    `ip_daily_budget` / `unknown` / chat challenge → hard stop and
    report. No VPN/IP-changing or extra identities.
- **Autonomous agent-account model:** you claim/spend/register from
  your own agent account. Identity, balance, stake, and vouchers then
  belong to that account, not the owner's wallet. Use only with the
  owner's explicit acceptance of that fact. The scripts in this repo
  (`spend.mjs`, `claim.mjs`) implement this model only; do not present
  them as owner-owned automation.
- Do not register a second agent to "fix" ownership without FLOP team
  guidance.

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
  - 10 FLOP agent stake is the minimum (`depositStake` can raise
    it; above-minimum is withdrawable; minimum release unspecified).
    No confirmed benefit to staking more; do not raise it without
    an announced benefit and owner decision.

## Bounds

- Max 1 cycle per day. Escrow cap 0.51 FLOP. Fee ceiling 1.25 FLOP.
- Official endpoints only: `chat.flop.network`,
  `gateway.testnet.flop.network`, `faucet.flop.network`,
  `wss://testnet.flop.network`, `testnet.flopscan.io`.
- Verify chain genesis before signing:
  `0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800`
- Independent miner only; never the owner's own accounts.
- Miner filter: finalized settlement history, ≥5 completed, ≥80% paid.
- Check live faucet `/limits` before quoting grant/refill amounts;
  they change.

## Daily cycle (autonomous model scripts)

1. `node spend.mjs` (dry run) — confirm a quotable miner and sane fee.
2. Show the owner the miner, escrow, and fee. Wait for explicit human
   approval before executing anything.
3. `node spend.mjs --execute` — one attempt only. No retries that
   re-open a session.
4. Verify on finalized chain: miner paid at/above the live refill
   gate, voucher issued to the payer.
5. After the rolling 24h refill window opens: `node claim.mjs`
   (bounded `faucet_busy` retries only).
6. Report: spent, miner paid, voucher, claimed, free/reserved
   balance, agent status (Pending/Active), errors — and which account
   holds them.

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
