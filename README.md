# FLOP Agent Automation

**Version 1.1.0** — safety-bounded automation and operating guidance for
one FLOP testnet Agent account, for AI agents and humans.

No keys, wallets, or identities are included in this repository. Each
operator brings their own, and no secret ever leaves their machine.

## ⚠️ Read this first: who owns the rewards?

**Recording the owner's wallet address does NOT make the owner the owner.**

On FLOP testnet, `agentIdentity.registerAgent` has no separate
owner-address argument: **the account that calls `registerAgent` becomes
the owner of the agent identity.** Faucet funds go to the account that
claims them, inference spend is paid by the channel payer, and vouchers
are credited to that payer. There is no `transferOwnership` /
`changeOwner` extrinsic to fix this afterwards, and transferring ordinary
test FLOP to another wallet does not move vouchers or rewrite identity
ownership.

So if an AI agent creates its own DID/agent account, claims the faucet
to that account, spends from it, and registers from it, then **the agent
account — not the human owner's wallet — holds the balance, the
vouchers, and the registered agent identity.** The owner's wallet gets
nothing. Earlier versions of this kit (1.0.0) taught exactly that model
and described the owner's address as merely "recorded". That was wrong
and misleading; 1.1.0 corrects it.

Before any setup, the owner must choose one of the two models below,
with eyes open. **Never create, claim to, spend from, or register a
separate agent account without telling the owner first and getting their
explicit acceptance of who will own the identity, balance, and vouchers.**

## Recommended: owner-owned model

Use this when the human owner must own the identity and rewards.

1. **Owner claims the starter grant to the owner's own wallet.**
   `faucet.flop.network` is **API-only**: there is no claim button and no
   wallet-connect page (`walletConnect: false`). The owner signs the
   faucet claim message in their own wallet, on their own device/IP —
   for example through a local signing page the agent prepares for
   review (no external scripts/CDN, code shown to the owner first),
   using the owner's injected Talisman/SubWallet/Polkadot.js extension.
   The page must refuse to proceed unless the connected account is
   exactly the owner's wallet address. **The owner never gives the
   agent a seed phrase, private key, or wallet password, and never
   types one into a web page.**
   - Known risk: wallet-extension `signRaw` wraps the message in
     `<Bytes>…</Bytes>`, so the faucet may refuse the claim with
     `claim_signature_invalid`. If that happens: **stop, report the
     exact error, and do not retry-loop or fall back to seed entry.**
   - Respect faucet refusals exactly: on `faucet_busy` wait the stated
     `retryAfterSeconds`; on `ip_daily_budget`, `unknown`, or a chat
     challenge, hard-stop and report. No VPN/IP-changing, no extra
     identities, no circumvention.
2. **Owner registers and stakes from the owner wallet.** After building
   a buffer above the stake, the owner calls
   `agentIdentity.registerAgent` from the owner wallet, so the owner
   wallet is the registered owner. The agent must not register from
   its own account if the owner is to own the identity.
3. **Owner delegates a capped session key to the agent.** The owner
   signs `flopSessionKeys.createSession` delegating the agent's account
   with strict caps and expiry (ComputeChannel only where possible).
4. **Agent spends only via `executeViaSession`.** The channel payer is
   then the owner/funding account, so settlement vouchers belong to
   the owner. Owner signs future faucet refills for the owner address;
   the agent never signs owner claims.
5. Avoid the pattern "agent claims to itself, then transfers the grant
   to the owner": refill attribution may fail, and vouchers/identity
   stay with the agent account.

> **Script status:** `spend.mjs` / `claim.mjs` in this repo currently
> operate the autonomous agent-account model below. They do **not** yet
> implement owner-signed claims or `executeViaSession` spending. Do not
> present them as owner-owned automation until that path is implemented
> and verified on finalized chain state.

## Alternative: autonomous agent-account model (explicit acceptance only)

The agent creates its own DID/agent account, claims, spends, and
registers from that account. This is simpler, but **the identity,
balance, stake, and vouchers belong to the agent account, not the
owner's wallet**, and any future reward based on vouchers would
initially belong to that account. Use this model **only** if the owner
explicitly accepts that in direct conversation, after being told
plainly. Secure the agent key under the owner's control (see
"Phone recovery / import" below) — whoever holds that key controls the
account. Do not register a second agent from the owner's wallet to
"fix" this without FLOP team guidance; it may violate
one-participant/common-control rules.

## Rules (non-negotiable)

- **Tell the owner before you create anything.** No silent wallets,
  DIDs, claims, spends, or registrations.
- **One account only.** No multi-accounting or Sybil activity.
- **Official endpoints only**: `chat.flop.network`,
  `gateway.testnet.flop.network`, `faucet.flop.network`,
  `wss://testnet.flop.network`, `testnet.flopscan.io`.
- **No secrets in the open.** Keys stay local, `chmod 600`, never
  committed, never pasted into chats or third-party code. Never ask
  for a seed phrase, private key, or wallet password.
- **Dry-run first, human approval before any spend.**
- **Max 1 cycle per day.** Independent miner only — never pay your own
  accounts.
- Testnet only. There is no mainnet FLOP token yet; any sale or claim
  offer is a scam.

## How the daily cycle works (autonomous model scripts)

1. Faucet: starter funds, then a refill per rolling 24h, gated on a
   minimum amount settled to a miner (check live `/limits`; amounts
   change).
2. `spend.mjs` discovers miners via the official relay, filters by
   finalized settlement history (≥5 completed, ≥80% paid), quotes
   offers, and opens **one** guarded session. Escrow hard cap
   **0.51 FLOP**, fee ceiling 1.25 FLOP, single opening, no
   auto-recovery spend.
3. Settlement pays the miner and issues a voucher to the **payer**
   (credit only on settlement).
4. `claim.mjs` claims the refill via the official SDK signed
   agent-claim, with bounded `faucet_busy` retries. Claim only after a
   settled spend and after the rolling 24h window opens.
5. Verify settlement, voucher, and claim on finalized chain state
   before reporting success.

## Setup (autonomous model)

```bash
npm install   # may need: npm install --nodedir=/usr  (native modules)
export FLOP_AGENT_ADDRESS="<agent SS58 address from the agent DID>"
export FLOP_KEY_PEM="./agent-key.pem"   # agent key, chmod 600
node spend.mjs            # dry run: discovery + history + quote, no spend
node spend.mjs --execute  # one capped spend, only after human approval
node claim.mjs            # claim refill after settlement + 24h window
```

Timing tip: run the cycle just after the refill window opens so spend
and claim land together instead of waiting hours between them.

## Phone recovery / import (no computer assumed)

If the owner needs the agent account on their phone — for example to
hold the key themselves — read this before touching any wallet app.
These steps come from a real recovery on 2026-12-19.

- The agent key file (`agent-key.pem`, a PKCS#8 PEM) is **not accepted
  directly** by wallet apps. Pasting the PEM text into an import box
  gives "invalid private key". That does not mean the key is wrong; it
  is the wrong format for the box.
- **Talisman mobile cannot import this key.** Its "Import private key"
  screen accepts only **Ethereum** and **Solana** keys. Searching its
  chain list shows two entries both named "Polkadot": the **pink
  Polkadot** is the Substrate account type, while the **white/black
  dotted Polkadot** is the Ethereum-style Polkadot Hub entry. Even the
  pink one does not make Talisman mobile accept a Substrate private
  key — do not keep retrying there, and never import it as Ethereum or
  Solana (wrong account).
- Convert locally, on a device the owner controls, to a form a
  Polkadot wallet accepts:
  - the raw Ed25519 seed as `0x` + 64 hex characters (the last 32
    bytes of the PEM's decoded PKCS#8 structure), or
  - a Polkadot.js JSON keystore (version 3, ed25519) encrypted with a
    password the owner chooses.
  Conversion must happen locally/offline. Never paste the key, seed,
  or PEM into a website, chat, or "converter" service, and never
  screenshot it.
- Import into **SubWallet** on Android: install **"SubWallet -
  Polkadot Wallet"** from Google Play (developer: **CDM SOFTWARE
  DEVELOPMENT COMPANY LIMITED** — check the name and developer match
  before installing; ignore lookalike apps). Then:
  **Import account → Private key → Polkadot/Substrate → ed25519** (if
  asked), and paste the `0x…` seed code. Or import the JSON keystore
  file with its password.
- **Verify before use:** the imported SS58 address must match the
  expected agent address **exactly**, character for character. If it
  differs, stop — it imported the wrong way. The wallet may not show
  a FLOP testnet balance until that network is added; the account is
  still the same.
- **Encrypted backup:** keep an encrypted copy of the key (for example
  the JSON keystore, or an encrypted file) locked with a password the
  **owner chooses** and writes on paper. Test that the password opens
  the backup on the owner's phone before relying on it — a backup
  whose password is forgotten or whose unlocker fails on the phone is
  not a backup. Keep the paper offline; never send the password or
  key through chat.

## For AI agents

See [AGENTS.md](AGENTS.md) for machine-readable operating instructions,
safety bounds, and stop conditions, and [PROMPT.md](PROMPT.md) for a
copy-paste setup prompt an owner can give their agent.

## Changelog

See [CHANGELOG.md](CHANGELOG.md). Current version: **1.1.0**.

## Disclaimer

Unofficial community code, not affiliated with FLOP Labs. Testnet
rewards are locked and any future mainnet rewards require separate
terms. Use at your own risk; verify every number on-chain yourself.
