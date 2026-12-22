# Changelog

## 1.2.2 — 2026-12-22

- **Clark swarm corrections folded in** (Issue #1 by amalooker/Clark,
  verified against live `/limits` and settled records): same-nonce
  retry for `faucet_busy`/`signing_held` (nothing reserved; fresh
  nonce teaching was wrong; only full-queue failed nonce goes
  higher; unknown = same nonce); `signing_held` hard stop unless
  explicitly owner-amended, `signingHeld == false` added to the
  dip pre-check (unreliable predictor, noted); clean-dip cutoffs
  `waiting < 68` / `pendingGrants < 218` labelled heuristic, not
  official; refill live limits (starter 5, refill 10, cap
  100/rolling 24h, cooldown 86400s, min spend 0.425, multiplier `2`
  undefined — not 2× escrow); voucher `min(escrow, Gn × 2e-8)`;
  0.505 labelled this kit's choice, not official; stake exactly
  10/keep 10, Pending does not block vouchers/refills, activation
  payoff unverified; `ip_daily_budget` rolling-24h hard stop.
- `claim.mjs`: `signingHeld` pre-check defer, `signing_held` hard-stop
  exit 15, same-nonce wording on busy/unknown, retryAfter surfaced.
- README current-version line corrected (was stale at 1.2.0).

## 1.2.1 — 2026-12-20

- **Voucher-tariff lesson added** (README, AGENTS, PROMPT):
  vouchers match the metered work tariff, not the escrow. Evidence:
  ATOMS 500-agent sample, 16–19 Dec 2026 — escrow 5,339.75 FLOP,
  tariff 8.0798 FLOP, 99.85% above-tariff
  (https://x.com/atoms_res/status/2134358827411607872,
  more-vouchers.vercel.app; sampled channels, raw data not
  recomputed, checker author/source unnamed), confirmed by our own
  0.00008286 FLOP voucher on a one-sentence 128-max-token spend at
  0.505 escrow. Tiny-voucher wording updated from "anomaly" to
  expected tariff behaviour.
- **Escrow floor restated:** do not lower escrow below the refill
  gate (`minerPaid >= 0.425`; 0.505 at 85% = 0.42925). Opening fee
  ~1.16 FLOP dwarfs the tariff; cycle nets ~+8.33 FLOP after the
  10 FLOP refill.
- **Guidance + test plan:** the lever for a larger voucher is more
  real useful work per channel (longer output / larger model within
  `minEscrow <= 0.51`), measured after the fact; no padding or fake
  work. Added `docs/bigger-workload-test-plan.md` (dry-run-first,
  exact-total approval, baseline 0.00008286; plan only, authorises
  no spend).
- Documentation only; no behaviour, amounts, or gates changed.

## 1.2.0 — 2026-12-19

Method upgrade from a full day of real failures and recoveries
(ownership, starter congestion, miner disconnect, exact-total
approval). Documentation and code guards together:

- **Step one first:** verify the starter claim under current
  congestion before teaching the full sequence. Faucet is API-only
  (no claim button); async queue claim (`async: true` + receipt
  status poll) over retries; `/limits` congestion pre-check
  (`queue.waiting` / `pendingGrants`) and defer instead of burning
  attempts; shared-IP wall (3 grants/day/IP, `ip_daily_budget` hard
  stop); owner-device claim and FLOP Chat starter pool as in-rules
  workarounds. No second starter; sending FLOP to a fresh account
  kills starter eligibility. Refill only after settled
  `minerPaid >= 0.425`, clock = previous grant + 24h.
- **Spending guards:** escrow floor 0.500 at 85% miner share for the
  0.425 gate, planned 0.505, cap 0.51; routes rotate so dry-run
  re-poll for `minEscrow <= 0.51`, never chase 1.1+ escrow when the
  balance cannot survive failure; miner paid history is not
  protection; exclude a miner after an identical mid-session
  disconnect failure (two-case pattern, flop-labs/network#4065).
- **Exact-total approval, enforced in code:** owner approves exact
  escrow+fee total in their own chat (relayed approval is not owner
  approval). `spend.mjs --execute` now requires
  `--approved-total=<FLOP>` and aborts before signing/broadcast if
  live escrow+fee exceeds it (quote, open-validation, and broadcast
  checks; exact decimal parsing, no floats). Dry run prints the exact
  total and command. `--exclude-miner=<SS58>` (repeatable) /
  `FLOP_EXCLUDED_MINERS` filters excluded miners in discovery.
- **`claim.mjs` hardened:** `/limits` congestion pre-check with
  defer exit (defaults `queue.waiting >= 68` /
  `pendingGrants >= 218`, env-overridable, fail-closed), one async
  claim attempt per run (no busy-retry loop), distinct hard-stop exit
  codes (`ip_daily_budget`, `chat_challenge`, unknown, busy), and a
  `--dry` mode (pre-check + signer match, no claim POST).
- **Failed settlement:** no second spend, no refill; recovery quote
  and exact-total approval before paying (recovery can exceed
  escrow); escrow may return after expiry/close — read-only
  post-expiry recheck with exact numbers.
- **Verification:** settlement and voucher on finalized chain state;
  tiny-voucher anomaly (~0.00008286 units vs expected 0.505, seen
  twice) reported scaled, refill gated on `minerPaid` not voucher
  size; balance reported free + reserved = total; stake minimum is
  a floor, not a target. Screenshots/exact numbers as evidence;
  congestion numbers decide timing; phone-only owner, one step at a
  time; no account/method/beneficiary substitution without telling
  the owner first.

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
