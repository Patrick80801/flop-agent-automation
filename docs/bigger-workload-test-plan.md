# FLOP Bigger-Workload Voucher Test Plan

**Status:** Plan only. No live spend, claim, registration, or stake is authorised by this document.
**Purpose:** Test whether a genuinely larger metered workload produces a proportionally larger voucher, at the same escrow level as the baseline, before any repeat / farming decision is made.

---

## 1. Baseline (reference point)

| Item | Baseline value |
|---|---|
| Workload | One-sentence prompt |
| `maxTokens` | 128 |
| Escrow | 0.505 |
| Fee | ~1.161851 |
| `minerPaid` (finalised settlement) | 0.429250 |
| Voucher | 0.00008286 |
| Approx. total debit (escrow + fee) | ~1.666851 |
| Voucher per total debit (baseline) | 0.00008286 / 1.666851 ≈ 0.00004971 |
| Voucher multiple (baseline) | 1.00× by definition |

All comparisons in this test are against these numbers. Do not substitute a different baseline mid-test.

## 2. Lesson driving the test

**Voucher follows metered work, not escrow:**
`voucher = min(escrow, Gn × 2e-8)` (corrected 2026-12-22; escrow
binds only if escrow < Gn × 2e-8). Planned escrow 0.505 is this
kit's choice to clear the refill gate, not an official amount.

Evidence: ATOMS 500-agent sample — voucher size tracked the metered work / tariff, not the size of escrow locked.

Implications:

1. Raising escrow alone is not expected to raise the voucher, and is **not** what this test does.
2. The variable under test is **real metered work**: more genuine output tokens, a larger model at a higher tariff, or more turns — within the same escrow cap.
3. If the voucher does not scale with real work, the correct conclusion is that the tariff / route does not reward that work — not that escrow should be raised.
4. No padding, filler, repeated text, or fake work to inflate token count. Work must be a useful task whose output is wanted and checkable. Padding would also invalidate the test: it would not show whether *useful* larger work is rewarded, and it risks looking like abuse.

## 3. Fixed constraints (do not vary)

| Constraint | Value / rule |
|---|---|
| Escrow cap | 0.51 maximum |
| Planned escrow | 0.505 |
| Fee ceiling | 1.25 — abort above this |
| Route eligibility | Only routes with `minEscrow <= 0.51` |
| Excluded miner | `5GdiJAZLRpB4Ps3N8XsXCALwLgyrsSb5beV9xuZQsKevZmA3` — permanently out, no exceptions, no re-test |
| Attempts | One attempt only |
| Approval | Owner approves the **exact total** in their own chat before signing |
| Total movement | Abort if the total moves after approval — do not sign a different total |
| Settlement gate | Finalised settlement with `minerPaid >= 0.425` |
| Voucher gate | Voucher must scale vs. baseline 0.00008286 (see §6) |
| Refill | Only after grant + 24h **and** verification — not before, not on assumption |

No secrets, keys, seeds, or other addresses are recorded in this plan. The excluded miner above is the only identifier included, because exclusion must be checkable.

## 4. Workload options, ranked

Ranking is by (a) how cleanly it isolates the metered-work variable, (b) settlement / timeout / capacity risk, and (c) whether it stays inside the escrow cap without other changes.

### Option 1 — Longer real output (preferred)

Same model / route class as baseline, same escrow, but a genuinely useful task with a larger output budget.

- Variants: `maxTokens` 1024 first; 2048 only if 1024 settles cleanly and a later, separately approved test is wanted. Do not jump straight to 2048 in the single attempt unless the dry-run quote and route capacity clearly support it.
- Task design: a real deliverable that naturally needs the length — e.g. a structured analysis, a full draft, a detailed comparison table with reasoning, or a multi-section summary of supplied material. The output must be usable and its completeness checkable (sections present, questions answered), so "more tokens" also means "more work done".
- Why first: it changes one variable (output length / metered tokens) while holding model, tariff class, escrow, and route eligibility constant. Cleanest read on whether voucher scales with metered work.
- Risks:
  - *Settlement:* Longer generation = longer channel / settlement window. Risk of settlement not finalising within the expected window, leaving escrow locked until expiry. Mitigation: confirm route timeout / channel expiry comfortably exceeds expected generation time in the dry run; record expiry block/time before signing.
  - *Timeout:* Client, gateway, or miner timeout on a long generation can abort mid-stream after escrow is locked. Mitigation: prefer 1024 over 2048 for the single attempt; ensure the request path has no shorter timeout than the route allows; do not retry inside the same attempt.
  - *Capacity:* A miner that handled 128 tokens may not have capacity / context / throughput for 1024–2048, or may truncate. Mitigation: route must advertise / quote the requested `maxTokens`; if output is truncated well below the budget, record actual output tokens — a truncated run is not a valid scaling test.
  - *Cap:* Higher metered cost must still fit escrow 0.505 / cap 0.51 and fee ceiling 1.25. If the dry-run quote exceeds either, abort — do not raise escrow to fit.

### Option 2 — Larger model within cap

A larger / higher-tariff model, same escrow cap, moderate output length.

- Task design: same useful task shape as Option 1, sized so the larger model's tariff still fits escrow 0.505 and fee ≤ 1.25. Keep `maxTokens` modest (e.g. 512–1024) so model tariff, not length, is the main change.
- Why second: it tests the tariff side of the lesson directly — if voucher follows tariff, a higher-tariff model should pay more per token. But it changes two things at once (model and per-token price, possibly route/miner too), so the read is less clean than Option 1.
- Risks:
  - *Settlement:* Larger models are slower per token and may be served by fewer miners; settlement delay and locked-escrow risk are higher than Option 1. Mitigation: same expiry check as Option 1, with more headroom.
  - *Timeout:* Higher latency + longer output compounds timeout risk. Mitigation: keep `maxTokens` lower than Option 1; abort on any quote that implies generation time near the route timeout.
  - *Capacity:* Fewer eligible routes with `minEscrow <= 0.51` for a larger model; the only eligible route may be the excluded miner or a route with poor settlement history. Mitigation: if no eligible non-excluded route quotes within cap, the test does not run — do not relax cap or exclusion to force it.
  - *Cap:* Higher tariff can push escrow or fee over the ceiling even at short length. Dry-run quote is decisive; over-ceiling = abort.

### Option 3 — Multi-turn in the same channel (only if supported)

Several genuine turns in one channel, cumulative metered work larger than baseline, one escrow.

- Task design: a real multi-step task where each turn depends on the previous answer (e.g. draft → critique → revise → final). Each turn must be substantive; no filler turns.
- Why third: potentially the largest metered work per escrow, but it depends on protocol / route support that is not yet confirmed, and it has the most failure modes. Only consider it if support for multi-turn in the same channel is explicitly confirmed for the chosen route before any signing.
- Risks:
  - *Settlement:* Settlement may occur per-turn, at channel close, or not at all if the channel is left open — each gives a different voucher read and a different locked-escrow exposure. Mitigation: confirm settlement semantics in advance; if they cannot be confirmed, do not run this option.
  - *Timeout:* Cumulative session time is the longest of the three options; any single turn timing out can strand the whole channel. Mitigation: cap total turns and total tokens in advance; define in advance what happens on a mid-session failure (stop, do not add turns, wait for expiry/settlement).
  - *Capacity:* Context growth across turns can exceed miner context / capacity mid-session. Mitigation: keep total context well inside the route's advertised limit; summarise between turns if needed rather than resending everything.
  - *Cap:* Cumulative metered cost across turns must stay within the single escrow 0.505 / cap 0.51. If per-turn metering can exceed escrow before the session ends, abort the option — do not top up escrow mid-test.
  - *Attribution:* If voucher is granted per channel rather than per turn, the scaling read may be muddy. Record per-turn tokens and the final voucher so the result is still interpretable.

### Ranking summary

| Rank | Option | Variable isolated | Settlement risk | Timeout risk | Capacity risk | Verdict |
|---|---|---|---|---|---|---|
| 1 | Longer real output (1024, then 2048 later) | Output tokens | Medium | Medium | Medium | Run this first |
| 2 | Larger model within cap | Tariff per token | Medium–High | Medium–High | High (fewer routes) | Run only if Option 1 settles and a tariff read is still needed |
| 3 | Multi-turn, same channel | Cumulative work | High (semantics unconfirmed) | High | High | Only if support is confirmed in advance |

One attempt means one option is run, not all three. Default choice: **Option 1 at `maxTokens` 1024**, unless the dry-run quote shows it cannot fit the cap, in which case stop and report — do not silently switch options or raise escrow.

## 5. Procedure

1. **Pre-checks (no signing):**
   - Confirm balance / free amount covers planned escrow + fee ceiling without touching reserved/staked amounts.
   - Confirm no open channel / locked escrow from a prior attempt is outstanding. If one is, stop — resolve that first.
   - Confirm the excluded miner is in the exclusion list in the exact code/config that will run.
   - Confirm the chosen workload task is written down in full (prompt, `maxTokens`, model/route class) before quoting.
2. **Dry-run quote:**
   - Obtain a quote showing **exact escrow, exact fee, and exact total**. Estimates, ranges, or "approximately" are not a quote.
   - Check: escrow ≤ 0.51 (planned 0.505), fee ≤ 1.25, route `minEscrow <= 0.51`, miner is not the excluded miner, workload fits the route's capacity/timeout.
   - If any check fails: abort, record why, do not sign, do not adjust caps to make it fit.
3. **Owner approval:**
   - Present the exact escrow, fee, total, workload, and route/miner eligibility to the owner.
   - Owner approves the **exact total** in their own chat. Approval of a different total, a range, or a previous quote does not carry over.
4. **Single attempt:**
   - Sign only if the live total still equals the approved exact total. **Abort if the total moves** — by any amount — and return for a fresh quote and fresh approval.
   - One attempt only. No automatic retry, no second spend to "fix" a failed or disappointing result.
5. **Verification:**
   - Wait for **finalised** settlement. A submitted, pending, or partially settled state is not a result.
   - Verify `minerPaid >= 0.425`.
   - Record actual output (tokens if reported, completeness of the useful task) and the voucher granted.
   - Compute the success metrics in §6.
6. **Refill:**
   - Refill only after grant + 24h rolling/cooldown **and** verification of the settlement/voucher. Check live limits first (2026-12-22: starter 5, refill 10, cap 100/rolling 24h, cooldown 86400s, min spend 0.425, multiplier 2 undefined); clean-dip 68/218 is a heuristic, not official, plus `signingHeld == false` when reported (unreliable predictor); one bounded claim — `faucet_busy`/`signing_held` retry same nonce after `retryAfterSeconds` (`signing_held` hard stop unless owner-amended), `ip_daily_budget` hard stop; no spend/register/stake before refill. Stake stays exactly 10; Pending does not block vouchers/refills.
   - If settlement did not finalise or voucher was not granted, there is no refill assumption — report the state and wait for expiry/settlement resolution.

## 6. Success metrics

Both metrics are required; neither alone is enough.

1. **Voucher multiple vs. baseline**
   `multiple = voucher / 0.00008286`
   - `multiple ≈ 1` despite materially larger real work → voucher does not scale with this workload/route. Test conclusion: negative.
   - `multiple` materially > 1 (e.g. tracking the increase in metered tokens/tariff) → voucher scales with metered work. Record the ratio of work increase to voucher increase, not just the headline multiple.
   - A tiny increase (within noise / rounding of baseline) is not scaling. Call it what it is.

2. **Voucher per total debit**
   `efficiency = voucher / (escrow + fee)` using the **actual** final escrow and fee, not the quote.
   - Baseline efficiency ≈ 0.00004971 (0.00008286 / 1.666851).
   - Success requires efficiency to improve over baseline, not merely the raw voucher to rise because total debit rose. Since escrow is held at 0.505 and fee is capped at 1.25, a genuine scaling voucher should lift efficiency clearly.
   - If voucher rises but efficiency falls, the bigger workload is worse value per unit spent — report that plainly.

**Pass condition (all must hold):**

- Finalised settlement, `minerPaid >= 0.425`.
- Voucher multiple materially > 1× baseline, in line with the larger metered work.
- Voucher per total debit > baseline ≈ 0.00004971.
- Output was the genuine useful task, substantially complete (not truncated filler).

Anything else is a fail or an inconclusive run, and must be labelled as such. A failed/inconclusive run does not authorise a second attempt without a new plan and fresh owner approval.

## 7. Hard stops

Stop immediately, do not sign / do not continue, and report if any of these occur:

- Dry-run quote is not exact (escrow, fee, total), or total moves after owner approval.
- Escrow > 0.51, planned escrow ≠ 0.505 without fresh approval, or fee > 1.25.
- Only eligible route has `minEscrow > 0.51`, or the route/miner is the excluded miner `5GdiJAZLRpB4Ps3N8XsXCALwLgyrsSb5beV9xuZQsKevZmA3`.
- Owner has not approved the exact total in their own chat.
- An open channel / locked escrow from a prior attempt is still outstanding.
- Workload would require padding/fake work to reach the token target.
- Multi-turn option chosen without confirmed same-channel support and settlement semantics.
- Settlement does not finalise, or `minerPaid < 0.425` — do not spend again to chase it; record, wait for expiry/resolution, report.
- Voucher is absent, zero, or does not scale — do not repeat the spend at higher escrow; the lesson says escrow is not the lever.
- Refill is proposed before grant + 24h and verification.
- Any step would require exposing a key/seed, using a third-party tool with the key, or acting outside the owner's instructions.

## 8. Recording template

Fill one row per attempt (expected: one row). Record actuals, not quotes, in the result columns. Leave blank rather than estimating.

| Field | Value |
|---|---|
| Date/time (WAT) | |
| Option run (1 / 2 / 3) | |
| Workload description (useful task) | |
| Model / route class | |
| `maxTokens` requested | |
| Actual output tokens (if reported) | |
| Output complete? (Y/N, note truncation) | |
| Route `minEscrow` | |
| Miner excluded? (must be No) | |
| Dry-run escrow (exact) | |
| Dry-run fee (exact) | |
| Dry-run total (exact) | |
| Owner approved exact total? (Y/N, time) | |
| Signed total (= approved total?) | |
| Channel expiry (block/time, if known) | |
| Settlement finalised? (Y/N, time) | |
| `minerPaid` | |
| `minerPaid >= 0.425`? (Y/N) | |
| Actual escrow debited | |
| Actual fee debited | |
| Actual total debit | |
| Voucher granted | |
| Voucher multiple vs. 0.00008286 | |
| Voucher per total debit | |
| Baseline efficiency (0.00004971) beaten? (Y/N) | |
| Balance after (free / reserved) | |
| Refill eligible at (grant + 24h) | |
| Refill claimed? (only after grant + 24h + verification) | |
| Verdict (pass / fail / inconclusive) | |
| Notes / anomalies | |

### Baseline row (for side-by-side comparison)

| Field | Baseline |
|---|---|
| Workload | One-sentence prompt |
| `maxTokens` | 128 |
| Escrow | 0.505 |
| Fee | ~1.161851 |
| Total debit | ~1.666851 |
| `minerPaid` | 0.429250 |
| Voucher | 0.00008286 |
| Voucher multiple | 1.00× |
| Voucher per total debit | ≈0.00004971 |

## 9. What this test does not do

- No live spend or claim is made by writing or approving this plan; each requires its own exact-total owner approval at run time.
- No escrow increase, no cap relaxation, no excluded-miner re-test, no padding/fake work.
- No second attempt, retry, or "one more to confirm" without a new plan and fresh approval.
- No conclusion about long-term farming economics from a single attempt — this test only answers whether voucher scales with bigger real work at the same escrow.
