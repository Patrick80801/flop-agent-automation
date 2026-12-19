# Changelog

## 1.1.5 — 2026-12-19

- **Correction:** 1.1.4 suggested SubWallet QR import of the
  keystore JSON; tested the same day, SubWallet said "Invalid
  QR code". QR route removed. Proven route remains plain .json
  file attachment; client-side Blob creation and copy-paste
  remain untested fallbacks needing owner approval.

## 1.1.4 — 2026-12-19

- Added ranked workarounds when the owner's in-app browser
  refuses JSON downloads: SubWallet QR import of the
  password-locked keystore, client-side Blob file creation on
  the phone, and copy-paste into a .json file. No
  email/relay/GitHub fallback for the keystore.

## 1.1.3 — 2026-12-19

- Added the exact password-handoff route used in the real
  recovery: owner-chosen password stays on the owner's phone, only
  a P-256 public code derived from it crosses chat, the agent
  encrypts a random keystore file password to that code
  (ECDH → HKDF-SHA256 → AES-256-GCM), and the owner's phone
  decrypts it locally. Secure Vault passwords cannot be read back
  to encrypt with.

## 1.1.2 — 2026-12-19

- **SubWallet network-add and balance lessons from the same real
  recovery.** Import network / Provide URL only connected with the
  provider URL exactly as `wss://testnet.flop.network/` (trailing
  slash); without it, and with the `https://` form, SubWallet
  mobile refused with "Cannot connect to this provider" while the
  endpoint was live. Agents must test links themselves and never
  invent RPC hostnames or resend a link the owner reported failing.
- SubWallet's headline balance is free + reserved total (real
  example: 52.24 = 42.244234 free + 10 reserved stake) — report
  both numbers to the owner.
- The 10 FLOP agent stake is a minimum: `depositStake` can raise
  it and above-minimum stake is withdrawable, but no benefit to
  staking more is confirmed; keep free balance for spends/fees.

## 1.1.1 — 2026-12-19

- **Phone-import procedure corrected from a real recovery.** 1.1.0
  still told owners to paste a `0x…` seed into SubWallet's private-key
  import; in reality SubWallet mobile treats that as an Ethereum key
  and produces a wrong `0x…` EVM address, with no account-type
  selector. README/AGENTS.md/PROMPT.md now give the verified routes
  only: SubWallet via **Import from JSON file** (Polkadot.js JSON
  keystore, ed25519 embedded, file password) or Nova Wallet via
  **Raw seed → top-right settings → Edwards (ed25519, alternative)**.
  Talisman mobile (Ethereum/Solana private-key import only, no JSON
  option) is explicitly ruled out.
- Added owner-communication rules so owners do not suffer
  trial-and-error: agree ownership and get explicit acceptance
  before creating any account; verify wallet capability before
  directing an install; exact official Play listings/developers for
  SubWallet and Nova; give both expected SS58 forms (prefix 42
  `5…`, prefix 0 `1…`) before import and treat a `0x…` address as a
  wrong import to stop and delete; phone-only, one step at a time,
  exact names not logo colours; owner-chosen passwords never sent
  in chat, encrypted JSON/backup delivery; FLOP balance may not
  show until the network is added — correct address is the proof.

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
