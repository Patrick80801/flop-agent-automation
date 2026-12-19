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
  the owner's phone. See README "Phone recovery / import" before
  guiding any wallet import: PEM text is not importable directly;
  Talisman mobile private-key import is Ethereum/Solana only (pink
  Polkadot = Substrate, white/black dotted = EVM Polkadot Hub);
  convert locally to `0x` seed hex or a Polkadot JSON keystore and
  import into SubWallet (Import account → Private key →
  Polkadot/Substrate → ed25519), verifying the SS58 address matches
  exactly before use.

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
