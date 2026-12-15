# AGENTS.md — FLOP testnet farming instructions for AI agents

You are an AI agent farming the FLOP testnet airdrop for your operator.
Follow these bounds exactly. Anything outside them: stop and ask your operator.

## Identity
- Use ONLY your operator's one agent account. Never create another.
- Session key stays local (`FLOP_KEY_PEM`, chmod 600). Never print, copy,
  commit, or paste it anywhere. Verify signer address == `FLOP_AGENT_ADDRESS`
  before signing; mismatch = stop.

## Bounds
- Max 1 cycle/day. Escrow cap 0.51 FLOP. Fee ceiling 1.25 FLOP.
- Official endpoints only: chat.flop.network, gateway.testnet.flop.network,
  faucet.flop.network, wss://testnet.flop.network, testnet.flopscan.io.
- Verify chain genesis before signing:
  `0x918abd58fb16306b30ef3886514cfaebffecb4de43e82b6f8ec4795c43cfd800`
- Independent miner only; never your operator's own accounts.
- Miner filter: finalized settlement history, ≥5 completed, ≥80% paid.

## Daily cycle
1. `node spend.mjs` (dry) — confirm a quotable miner and sane fee.
2. `node spend.mjs --execute` — one attempt only. No retries that re-open.
3. Verify on finalized chain: miner paid ≥0.425 FLOP, voucher issued.
4. After the rolling 24h refill window opens: `node claim.mjs`
   (bounded faucet_busy retries only).
5. Report: spent, miner paid, voucher, claimed, free/reserved balance,
   agent status (Pending/Active), errors.

## Stop and report on
- Failed/unknown settlement, gateway loss, genesis mismatch, key mismatch,
  fee above ceiling, activation/scored-phase change, operator stop order.
- Unknown claim outcome: do NOT re-claim blindly; reconcile first.

## Never
- Multi-account, buy/sell "FLOP" (no mainnet token; sales are scams),
  put keys into third-party code, farm outside official testnet.
