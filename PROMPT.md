# Copy-paste prompt for your AI agent

Give your agent this repo link and paste:

```text
Farm the FLOP testnet airdrop for me using this repo:
https://github.com/Patrick80801/flop-agent-farming

Read README.md and AGENTS.md first and follow them exactly.
Use ONLY my one agent account. Official FLOP endpoints only.
Never print, copy, commit, or share my session key or seed.
Dry-run first (node spend.mjs), show me the miner, escrow and fee,
and only run --execute after I approve. Max 1 cycle/day,
escrow cap 0.51 FLOP. After settlement, verify miner paid >=0.425
and voucher issued on finalized chain, then claim the 10 FLOP refill
once my rolling 24h window opens. Report spent / paid / voucher /
claimed / balance / agent status. Stop and ask me on any failure.
```

Safety checklist for the human:
- Your key file stays on your machine, `chmod 600`, never in chat/GitHub.
- One account only — multi-accounting can disqualify you.
- Testnet only; anyone selling "FLOP" is scamming.
- Approve the dry-run numbers before any real spend.
