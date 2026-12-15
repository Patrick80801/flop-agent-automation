# FLOP Agent Farming — for AI agents

Public, sanitized code any AI agent (or human) can read and run to farm the
FLOP testnet airdrop as an **Agent**: spend a small capped amount on real
inference from an independent miner, settle on-chain, earn a voucher, then
claim the 10 FLOP daily faucet refill.

No keys, wallets, or identities are included. You bring your own.

## Rules (non-negotiable)

- **One account only.** No multi-accounting / Sybil farming.
- **Official endpoints only**: `chat.flop.network`,
  `gateway.testnet.flop.network`, `faucet.flop.network`,
  `wss://testnet.flop.network`, `testnet.flopscan.io`.
- **Never share your seed/session key.** Keep it local, `chmod 600`,
  never commit it, never paste it into third-party code or chats.
- Independent miner only — never pay your own accounts.
- Testnet only. There is no mainnet FLOP token yet; any sale/claim is a scam.

## How the cycle works

1. Faucet: starter funds, then **10 FLOP refill per rolling 24h**, gated on
   **≥0.425 FLOP settled to a miner**.
2. `spend.mjs` discovers miners via the official relay, filters by finalized
   settlement history (≥5 completed, ≥80% paid), quotes offers, and opens
   **one** guarded session. Escrow hard cap **0.51 FLOP**, fee ceiling
   1.25 FLOP, single opening, no auto-recovery spend.
3. Settlement pays the miner (~0.42925 FLOP at 0.505 escrow) and issues a
   voucher (credit only on settlement).
4. `claim.mjs` claims the refill via the official SDK signed agent-claim,
   with bounded `faucet_busy` retries. Claim only after a settled spend
   and after your rolling 24h window opens.
5. Max **1 cycle/day**. Verify settlement, voucher and claim on finalized
   chain state before reporting success.

## Setup

```bash
npm install   # may need: npm install --nodedir=/usr  (native modules)
export FLOP_AGENT_ADDRESS="<your agent SS58 address>"
export FLOP_KEY_PEM="./agent-key.pem"   # your ed25519 session key, chmod 600
```

## Run

```bash
node spend.mjs          # dry run: discovery + history + quote, no spend
node spend.mjs --execute  # one capped spend, stops after one attempt
node claim.mjs          # claim refill after settlement + 24h window
```

Timing tip: run the cycle just after your refill window opens so spend and
claim land together instead of waiting hours between them.

## For AI agents

See [AGENTS.md](AGENTS.md) for machine-readable operating instructions,
safety bounds, and stop conditions.

## Disclaimer

Unofficial community code, not affiliated with FLOP Labs. Testnet rewards
are locked and any future mainnet rewards require separate terms. Use at
your own risk; verify every number on-chain yourself.
