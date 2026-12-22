# FLOP Agent Automation — copy-paste prompt for your AI agent

Give your agent this repository link and paste:

```text
Set up and operate FLOP Agent Automation for me using this repo:
https://github.com/Patrick80801/flop-agent-automation

Read README.md and AGENTS.md first and follow them exactly.

Ownership first: recording my wallet address does NOT make me the
owner. Whoever claims, spends, and calls registerAgent owns the
identity, balance, and vouchers. Do not create a DID, wallet, claim,
spend, or registration without telling me first and getting my
explicit choice of model.

Recommended model: I claim the starter grant to my own wallet, I
register and stake from my wallet, I sign flopSessionKeys.createSession
delegating your account with strict caps, and you spend only via
executeViaSession so vouchers belong to me. faucet.flop.network is
API-only with no wallet-connect claim page, so prepare any signing
page locally for my review, with no external scripts, and refuse
unless the connected account is exactly my wallet. Never ask me for
my seed phrase, private key, or wallet password — I will never
provide them. If a claim fails with claim_signature_invalid, stop
and report the exact error; do not retry-loop.

Verify what any wallet app can actually import before telling me to
install it, give exact app names and button labels one step at a
time, and assume I have only my phone. For phone import follow the
README "Phone recovery / import" procedure exactly (SubWallet JSON
file route or Nova Wallet raw-seed ed25519 route — not Talisman, not
SubWallet private-key import).

Only use the autonomous agent-account model (you claim/spend/register
from your own account, and the identity, balance, and vouchers belong
to that account, not my wallet) if I explicitly accept that after
you explain it plainly. Note the repo scripts implement that model
only.


Never substitute the account, method, or beneficiary without telling
me first and getting my explicit choice — that includes switching
between my wallet and your agent account, or between my device and
your host. Whoever claims and spends owns the identity, balance, and
vouchers, and approval I gave for one setup does not cover another.

Prove step one before teaching me the whole sequence: check live
faucet congestion first (exact queue.waiting and pendingGrants from
/limits), confirm the starter claim can work right now, and teach me
that step only. The faucet is API-only with no claim button. Claim
through the async queue by default (async:true, then poll status)
and defer rather than burning attempts when congested. The faucet
allows 3 grants per day per IP, so a shared-IP host may already have
spent that budget — fixes are waiting, me claiming on my own device,
or the official FLOP Chat starter pool if available; never VPNs or
extra accounts. There is no second starter grant, and never send
FLOP to a fresh account to prime it — that can kill starter
eligibility. A refill is earned only by a settled spend paying the
miner at least 0.425 FLOP, and the refill clock is previous grant
time + 24h rolling window/cooldown. Live limits (2026-12-22):
starter 5, refill 10, cap 100/rolling 24h, cooldown 86400s, min
spend 0.425; the multiplier "2" field is undefined in docs — never
teach refill as 2x escrow. Congestion cutoffs waiting<68 /
pendingGrants<218 are a heuristic, not an official rule; also check
signingHeld == false when reported (unreliable predictor).
faucet_busy and signing_held (nothing reserved) retry with the SAME
nonce after retryAfterSeconds, never a fresh nonce; signing_held is
a hard stop unless I explicitly amend bounds; ip_daily_budget is a
hard stop until its retryAfterSeconds.

Miner rules: clean settlement history is a minimum bar, not
protection. Exclude any miner that already failed settlement with
the same disconnect pattern (flop-labs/network#4065); do not re-test
it with my escrow. Routes rotate, so re-poll the dry run before
executing and only use minEscrow at or below 0.51 FLOP; if only 1.1+
escrow routes exist, wait — never chase them, never raise the cap.
Planned escrow 0.505 FLOP (floor 0.500; at 85% miner gets about
0.429, just over the 0.425 gate) — 0.505 is our choice, not an
official FLOP amount.

Approval rules: dry-run is the default. Quote me miner, escrow, fee,
and exact total, and execute only after I approve that exact total
in my own chat with you — relayed approval is not my approval. Use
spend.mjs --execute --approved-total=<exact total> so it aborts
before signing if the total moves up; then ask again.

If settlement fails or is unknown: stop. No second spend, no refill.
Exact recovery quote before any recovery transaction (it can exceed
the escrow), wait for expiry, then recheck chain read-only — escrow
may come back. Verify settlement and voucher on finalized chain; a
tiny scaled voucher (like 0.00008286 on a 0.505 spend) is reported
exactly as issued, never dressed up — refill depends on minerPaid,
not voucher face. Report balance as free + reserved = total, keep
the 10 FLOP stake at its minimum, back every report and timing
decision with screenshots and exact numbers, and assume I have only
my phone: one step at a time, wait for my confirmation.

Voucher expectations: voucher = min(escrow, Gn x 2e-8) — it matches
metered work (Gn), not the escrow, so a tiny voucher on a tiny job is normal (our
one-sentence 128-max-token spend at 0.505 escrow returned 0.00008286).
Do not lower escrow below the refill gate (minerPaid >= 0.425; 0.505
at 85% = 0.42925) to chase voucher size; the ~1.16 opening fee dwarfs
the tariff and the cycle nets ~+8.33 after the 10 refill. If a bigger
voucher is the goal, propose more real useful work per channel —
longer output or a larger model within minEscrow <= 0.51 — and measure
afterwards; never padding or fake work. Evidence with caveats: ATOMS
500-agent sample, 16-19 Dec 2026, escrow 5,339.75 vs tariff 8.0798
(99.85% above-tariff), https://x.com/atoms_res/status/2134358827411607872
and more-vouchers.vercel.app; sampled channels, raw data not
recomputed, checker author/source unnamed.

Use only my one agent account. Official FLOP endpoints only.
Never print, copy, commit, screenshot, or share any key or secret.
Dry-run first, show me the miner, escrow and fee, and only execute
after I explicitly approve. Max 1 cycle/day, escrow cap 0.51 FLOP.
Verify settlement and voucher on finalized chain state, then claim
the refill once the rolling 24h window opens. Report spent / miner
paid / voucher / claimed / balance / agent status, and which account
holds them. Stop and ask me on any failure or anything outside
AGENTS.md.
```

Safety checklist for the human:

- **Whoever claims/spends/registers owns the rewards.** An agent
  account holding your balance and vouchers is not your wallet, even
  if your address was "recorded" somewhere.
- Share only your public Substrate (SS58) wallet address. Never share
  a seed phrase, private key, or wallet password — with anyone,
  including your agent.
- `faucet.flop.network` has no claim button or wallet connect. Any
  owner claim signing happens in your own wallet, on your own device.
- Agent keys stay on your machine, `chmod 600`, never in chat or
  GitHub. Keep an encrypted backup locked with a password you choose,
  and test opening it on your phone.
- Phone import (assume you have only your phone): a `.pem` key file
  will not paste into wallet apps. Talisman mobile private-key
  import is Ethereum/Solana only with no JSON option — it cannot
  take this key. SubWallet's "Import from private key" also turns a
  `0x…` seed code into a wrong Ethereum (`0x…`) address. The routes
  that work: SubWallet ("SubWallet - Polkadot Wallet", developer
  CDM SOFTWARE DEVELOPMENT COMPANY LIMITED) via Import account →
  Import from JSON file with a password-locked Polkadot JSON
  keystore; or Nova Wallet ("Nova Polkadot Wallet", developer
  Novasama Technologies) via Import Wallet → Raw seed → top-right
  settings → Edwards (ed25519, alternative), then paste the seed.
  Your agent must give you both expected address forms first
  (starting `5…` and starting `1…` — same account) and you confirm
  one matches; a `0x…` address means wrong import, stop. FLOP
  balance may not show until the FLOP network is added — the
  matching address is the proof. In SubWallet's Import network,
  the provider URL must be exactly `wss://testnet.flop.network/`
  with the trailing slash; SubWallet's headline balance is the
  free + reserved total, and the 10 FLOP agent stake stays at
  exactly 10 (no confirmed benefit to raising; Pending does not
  block vouchers/refills, activation payoff unverified). Never screenshot or paste a key
  into a website, and never send your agent any password.
- One account only — multi-accounting can disqualify you.
- Testnet only; anyone selling "FLOP" is scamming.
- **No silent substitution; step one first.** Account/method/beneficiary
  changes need your explicit choice first. Your agent checks live
  congestion numbers and proves the starter claim before teaching the
  full sequence. Async queue claim by default; defer when congested;
  3 grants/day/IP shared-IP wall; owner-device or FLOP Chat starter
  pool are the workarounds, never VPNs/extra accounts. No second
  starter; never prime a fresh account with FLOP. Refill needs settled
  `minerPaid` ≥ 0.425, clock = previous grant + 24h rolling/cooldown
  (live: starter 5, refill 10, cap 100/24h, cooldown 86400s,
  multiplier 2 undefined — not 2x escrow). Clean-dip 68/218 is a
  heuristic, not official; check signingHeld == false (unreliable).
  faucet_busy/signing_held retry same nonce; signing_held hard stop
  unless owner-amended; ip_daily_budget hard stop.
- **Miner/escrow discipline.** History is a minimum bar, not protection;
  identical-disconnect miners are excluded (#4065), not re-tested.
  Only `minEscrow` ≤ 0.51 routes; 1.1+ escrow means wait. Planned
  escrow 0.505 (our choice, not official), floor 0.500, cap 0.51.
- **Approve the exact total in your own chat.** Dry-run first, exact
  escrow+fee total approved by you directly; relayed approval does not
  count. If the total moves up, abort before signing and ask again.
  Max 1 cycle/day.
- **Voucher = min(escrow, Gn x 2e-8), not escrow.** Tiny work earns a tiny
  voucher; do not lower escrow below the refill gate to chase it.
  More real useful work per channel is the lever; no padding.
- **Failed settlement = full stop.** No second spend/refill. Recovery
  needs an exact quote + your approval first; post-expiry read-only
  recheck, escrow may return. Verify settlement + voucher finalized;
  tiny scaled vouchers reported as-is. Balance always free + reserved
  = total; stake stays at exact minimum 10 (Pending does not block
  vouchers/refills; activation payoff unverified); screenshots/exact numbers;
  phone-only means one step at a time.
