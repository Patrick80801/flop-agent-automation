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
  free + reserved total, and the 10 FLOP agent stake is a minimum
  with no confirmed benefit to raising it. Never screenshot or paste a key
  into a website, and never send your agent any password.
- One account only — multi-accounting can disqualify you.
- Testnet only; anyone selling "FLOP" is scamming.
- Approve the dry-run numbers before any real spend, max 1 cycle/day.
