# FLOP Agent Automation

Professional, safety-bounded automation for operating one FLOP testnet
**Agent** account with an AI agent or by hand: the agent creates its own
DID, runs a small capped inference spend with an independent miner, settles
on-chain, earns a voucher, and claims the daily faucet refill.

No keys, wallets, or identities are included in this repository. Each
operator brings their own, and no secret ever leaves their machine.

## How ownership works

1. The AI agent creates its own DID / agent identity and session key
   locally, on the operator's machine.
2. The agent asks the owner for **one thing only**: their public
   Talisman / Substrate (SS58) wallet address, to record as the owner
   address for the agent identity.
3. The agent must **never** ask for — and the owner must never provide —
   a seed phrase, private key, wallet password, or recovery phrase.
   If a step needs an owner signature, the owner signs it themselves
   inside their own Talisman wallet; the agent never receives the seed.

## Rules (non-negotiable)

- **One account only.** No multi-accounting or Sybil activity.
- **Official endpoints only**: `chat.flop.network`,
  `gateway.testnet.flop.network`, `faucet.flop.network`,
  `wss://testnet.flop.network`, `testnet.flopscan.io`.
- **No secrets in the open.** Session keys stay local, `chmod 600`,
  never committed, never pasted into chats or third-party code.
- **Dry-run first, human approval before any spend.** Nothing executes
  until the operator approves the dry-run numbers.
- **Max 1 cycle per day.**
- Independent miner only — never pay your own accounts.
- Testnet only. There is no mainnet FLOP token yet; any sale or claim
  offer is a scam.

## How the daily cycle works

1. Faucet: starter funds, then a **10 FLOP refill per rolling 24h**,
   gated on **\u22650.425 FLOP settled to a miner**.
2. `spend.mjs` discovers miners via the official relay, filters by
   finalized settlement history (\u22655 completed, \u226580% paid), quotes
   offers, and opens **one** guarded session. Escrow hard cap
   **0.51 FLOP**, fee ceiling 1.25 FLOP, single opening, no
   auto-recovery spend.
3. Settlement pays the miner (~0.42925 FLOP at 0.505 escrow) and issues
   a voucher (credit only on settlement).
4. `claim.mjs` claims the refill via the official SDK signed
   agent-claim, with bounded `faucet_busy` retries. Claim only after a
   settled spend and after the rolling 24h window opens.
5. Verify settlement, voucher, and claim on finalized chain state
   before reporting success.

## Setup

```bash
npm install   # may need: npm install --nodedir=/usr  (native modules)
export FLOP_AGENT_ADDRESS="<agent SS58 address from the agent DID>"
export FLOP_KEY_PEM="./agent-key.pem"   # agent session key, chmod 600
```

The owner address supplied by the owner is a public Talisman / Substrate
address only. It is recorded for ownership; it grants no signing power
to the agent, and no seed is ever requested or stored.

## Run

```bash
node spend.mjs            # dry run: discovery + history + quote, no spend
node spend.mjs --execute  # one capped spend, only after human approval
node claim.mjs            # claim refill after settlement + 24h window
```

Timing tip: run the cycle just after the refill window opens so spend
and claim land together instead of waiting hours between them.

## For AI agents

See [AGENTS.md](AGENTS.md) for machine-readable operating instructions,
safety bounds, and stop conditions, and [PROMPT.md](PROMPT.md) for a
copy-paste setup prompt an owner can give their agent.

## Disclaimer

Unofficial community code, not affiliated with FLOP Labs. Testnet
rewards are locked and any future mainnet rewards require separate
terms. Use at your own risk; verify every number on-chain yourself.
