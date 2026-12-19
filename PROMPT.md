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
- Phone import: a `.pem` key file will not paste into wallet apps,
  and Talisman mobile private-key import is Ethereum/Solana only.
  Convert locally to a `0x…` seed code or Polkadot JSON keystore and
  import into SubWallet (Import account → Private key →
  Polkadot/Substrate → ed25519). Check the imported address matches
  exactly before use. Never screenshot or paste a key into a website.
- One account only — multi-accounting can disqualify you.
- Testnet only; anyone selling "FLOP" is scamming.
- Approve the dry-run numbers before any real spend, max 1 cycle/day.
