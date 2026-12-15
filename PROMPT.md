# FLOP Agent Automation — copy-paste prompt for your AI agent

Give your agent this repository link and paste:

```text
Set up and operate FLOP Agent Automation for me using this repo:
https://github.com/Patrick80801/flop-agent-automation

Read README.md and AGENTS.md first and follow them exactly.
Create your own DID / agent identity and session key locally.
Ask me only for my public Talisman / Substrate (SS58) wallet address
to record as the owner address. Never ask me for my seed phrase,
private key, or wallet password — I will never provide them, and if
an owner signature is needed I will sign it myself in Talisman.

Use only my one agent account. Official FLOP endpoints only.
Never print, copy, commit, or share the session key or any secret.
Dry-run first (node spend.mjs), show me the miner, escrow and fee,
and only run --execute after I explicitly approve. Max 1 cycle/day,
escrow cap 0.51 FLOP. After settlement, verify the miner was paid
>= 0.425 FLOP and the voucher was issued on finalized chain state,
then claim the 10 FLOP refill once my rolling 24h window opens.
Report spent / miner paid / voucher / claimed / balance / agent
status. Stop and ask me on any failure or anything outside AGENTS.md.
```

Safety checklist for the human:

- Share only your public Talisman / Substrate wallet address.
  Never share a seed phrase, private key, or wallet password.
- The agent creates its own DID; you keep full control of your wallet.
- The agent key file stays on your machine, `chmod 600`, never in
  chat or GitHub.
- One account only — multi-accounting can disqualify you.
- Testnet only; anyone selling "FLOP" is scamming.
- Approve the dry-run numbers before any real spend, max 1 cycle/day.
