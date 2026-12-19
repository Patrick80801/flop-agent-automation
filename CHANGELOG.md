# Changelog

## 1.1.0 — 2026-12-19

- **Ownership correction (important):** 1.0.0 taught that the agent
  creates its own DID and the owner's wallet address is merely
  recorded. In reality the `registerAgent` caller becomes the owner,
  and faucet funds, spend, stake, and vouchers belong to the
  claiming/paying account — the owner's wallet gets nothing under
  that model. README, AGENTS.md, and PROMPT.md now warn about this
  before setup, present the owner-owned model as recommended (owner
  claims/registers/stakes, owner-signed `flopSessionKeys.createSession`
  delegation, agent spends via `executeViaSession`), and allow the
  autonomous agent-account model only with explicit owner acceptance.
- Documented that `faucet.flop.network` is API-only (no wallet-connect
  claim UI), owner signing must stay in the owner's wallet/local page,
  and `signRaw` `<Bytes>` wrapping may cause
  `claim_signature_invalid` (stop and report).
- Added phone recovery/import guidance: PEM keys are not importable
  directly; Talisman mobile private-key import is Ethereum/Solana
  only (pink Polkadot = Substrate, white/black dotted = EVM Polkadot
  Hub); convert locally to `0x` seed hex or a Polkadot JSON keystore
  and import into SubWallet, verifying the SS58 address exactly.
  Includes encrypted-backup guidance with an owner-chosen password,
  phone-simple, no computer assumed.
- Noted the bundled scripts still implement the autonomous model only.

## 1.0.0

- Initial public release: capped inference spend + faucet refill
  claim, safety-bounded docs. Superseded on ownership by 1.1.0.
