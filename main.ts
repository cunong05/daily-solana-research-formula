// The Daily Solana Research Formula
// A practical AI workflow formula that automates daily Solana market research
// and alerting. Deterministic: Node 22 stdlib only, no network, no randomness,
// no wall-clock dependence. Writes the formula text to
// $MAKEFUN_OUTPUT_DIR/entry.txt

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ENTRY = `# The Daily Solana Research Formula
## A practical AI workflow for automated daily Solana market research and alerting

A research desk is not a dashboard. It is a loop with a memory: every morning it
reads the same sources in the same order, scores what it finds against thresholds
written down in advance, raises only the alerts that survive dedup, and files
everything so that tomorrow's run can be audited against today's. This formula is
that loop, specified tightly enough that two people running it independently on the
same day produce the same briefing.

---

## 1. What the loop reads — named sources, in a fixed order

The order matters: price first (what moved), chain second (why it might have
moved), sentiment third (who is talking about it), models last (what the machine
thinks it means). Never let sentiment run before price — sentiment chases price
and will invent a narrative for any move.

### 1.1 Price and market structure (read first, 06:55 UTC)
- **Binance spot SOL/USDT** (1m, 5m, 1h, 1d candles) — primary price truth.
  Cross-check against **Coinbase SOL/USD**; if the two disagree by more than
  0.15% at the same timestamp, flag a data-quality incident and do not trade
  on the number.
- **Coingecko SOL market data** — market cap, 24h volume, fully diluted
  valuation; used only for context, never as a trigger.
- **Binance SOL/USDT perpetuals** — open interest, funding rate (8h),
  long/short ratio. Funding above +0.05% per 8h = crowded longs; below
  -0.05% = crowded shorts.
- **Deribit / CME-style options snapshot** (where available) — 25-delta skew
  and 7-day implied volatility, for regime context only.

### 1.2 On-chain activity (read second, 07:00 UTC)
- **Solana RPC (Helius / Triton)** — transactions per second, block time,
  failed-transaction share, active addresses (24h), new addresses (24h).
  Baseline: TPS 2,500–4,000, block time ~0.4s, failed-tx share 10–20% on a
  normal day.
- **Solscan / SolanaFM** — top-20 token transfers by value, largest single
  wallet movements, exchange inflows/outflows (Binance, Coinbase, OKX
  hot wallets, labelled).
- **DeFiLlama (Solana chain TVL)** — total TVL, TVL change 24h, and the top
  5 protocols by TVL (Jupiter, Raydium, Kamino, Marinade, Jito). A single
  protocol moving more than 5% of chain TVL in 24h is a story, not noise.
- **Dune Analytics — Solana dashboards** — DEX volume (Jupiter + Raydium +
  Orca), new-token launches on pump.fun, memecoin graduation rate.
- **Helius webhooks / Solana validator watch** — slot lag, skipped slots,
  validator uptime; a network incident outranks every price signal.

### 1.3 Sentiment and flow (read third, 07:05 UTC)
- **X / Twitter** — tracked list of ~40 accounts (core devs, validators,
  Jupiter/Raydium/Kamino teams, Solana Foundation). Count mentions of SOL
  per hour; baseline 120–200/hour on a normal day.
- **LunarCrush** — SOL social volume, social dominance, Galaxy Score.
  Galaxy Score above 75 with social volume up more than 40% day-on-day is
  a crowded-attention flag, not a buy signal.
- **Fear & Greed Index (Alternative.me)** and **CryptoQuant exchange
  reserves** — slow-moving regime context, checked daily, acted on weekly.

### 1.4 Model outputs (read last, 07:10 UTC)
- **Momentum model** — 14-day RSI, 50/200-day moving-average cross,
  MACD(12,26,9) on daily closes. Outputs: TREND_UP / TREND_DOWN / RANGE.
- **Volatility model** — 30-day realised volatility, annualised; ATR(14)
  as a fraction of price. Outputs a volatility regime: CALM / NORMAL /
  ELEVATED / EXTREME.
- **Anomaly model** — z-score of today's 24h volume and TPS against their
  30-day rolling mean and standard deviation. |z| > 2 is an anomaly worth
  a human look; |z| > 3 is an alert on its own.

---

## 2. The daily run order — a checklist, not a vibe

| Step | Time (UTC) | Action | Output |
|------|-----------|--------|--------|
| 0 | 06:55 | Pull price + perps; verify Binance vs Coinbase within 0.15% | price snapshot |
| 1 | 07:00 | Pull on-chain: TPS, TVL, DEX volume, exchange flows | chain snapshot |
| 2 | 07:05 | Pull sentiment: X mentions, LunarCrush, Fear & Greed | sentiment snapshot |
| 3 | 07:10 | Run the three models on the snapshots | regime + signals |
| 4 | 07:15 | Score signals against the thresholds in §3 | scored signal list |
| 5 | 07:20 | Dedup against yesterday's alert log (§4) | alert candidates |
| 6 | 07:25 | Route alerts (§4), write the daily briefing | briefing + alert log |
| 7 | 07:30 | File snapshots + briefing to the archive, append to the 30-day rolling store | audit trail |

If any step's source fails, the run does NOT stop: it records SOURCE_MISSING for
that feed, carries the last good value forward with a STALE flag, and continues.
A run with a stale feed is labelled STALE in the briefing header. Three
consecutive days with the same source missing escalates to a human.

---

## 3. Noise vs signal — real thresholds, written down before the day starts

A signal fires only when a threshold is crossed AND the corroboration rule for
that signal is met. One indicator alone never fires an alert.

### 3.1 Price signals
- **P1 — Breakout:** daily close above the 20-day high AND 24h volume at least
  1.5x its 30-day average. Corroboration: funding rate not above +0.05%
  (a breakout into crowded longs is a trap, not a breakout).
- **P2 — Breakdown:** daily close below the 20-day low AND volume at least
  1.5x average. Corroboration: exchange inflows up more than 25% day-on-day
  (coins moving to exchanges to sell).
- **P3 — Volatility spike:** 24h range wider than 2.5x ATR(14). Corroboration:
  realised-vol z-score above 2. Action: widen stops, halve new position
  size, do not chase.

### 3.2 On-chain signals
- **C1 — Whale inflow:** a single exchange inflow above 100,000 SOL in 24h,
  or aggregate exchange inflows up more than 25% day-on-day. Corroboration:
  the same move visible on at least two labelled-exchange wallets.
- **C2 — TVL rotation:** one protocol's TVL moves more than 5% of chain TVL
  in 24h while chain TVL moves less than 1%. Corroboration: DEX volume in
  that protocol's pools up more than 50% day-on-day.
- **C3 — Network stress:** failed-transaction share above 35% for two
  consecutive hours, or TPS below 1,500 while block time exceeds 0.6s.
  Corroboration: validator skip rate above 5%. Action: treat all price
  signals as suspect until the network recovers; this is a data-quality
  alert, not a trade alert.
- **C4 — Memecoin froth:** pump.fun graduations above 300/day AND new-token
  launches above 25,000/day. Corroboration: DEX volume share of memecoins
  above 60%. Meaning: risk appetite is hot; tighten trailing stops on
  beta, do not add leverage.

### 3.3 Sentiment signals
- **S1 — Attention spike:** X mentions of SOL above 400/hour sustained for
  3 hours, or LunarCrush social volume up more than 40% day-on-day.
  Corroboration: price move less than 2% in the same window — attention
  without price movement is a setup; attention WITH a 5%+ move is a crowd.
- **S2 — Narrative break:** a tracked account (dev team, validator, or
  foundation) posts a material announcement (upgrade, halt, exploit,
  partnership). Corroboration: at least two independent sources within
  30 minutes. Action: immediate briefing update, regardless of thresholds.

### 3.4 Scoring — how signals combine
Each fired signal scores 1 point; a signal with its corroboration met scores
2 points. The day's posture is the sum:
- **0–1 points: QUIET.** Publish the briefing, no alerts.
- **2–3 points: WATCH.** One summary alert at 07:25 UTC, no pings.
- **4–5 points: ACT.** Alert immediately, with the named signals attached.
- **6+ points: ESCALATE.** Alert immediately and page the human; freeze
  automated position changes until the human acknowledges.

---

## 4. Alerts — raised, routed, and never repeated

### 4.1 Routing by severity
- **QUIET / WATCH:** the daily briefing only (email + a pinned message in
  the research channel). No push, no page. A WATCH day that stays a WATCH
  day is a success, not a missed trade.
- **ACT:** push notification to the research channel + email, with the
  firing signals, their values, and the corroboration attached. One message
  per signal set, not one per signal.
- **ESCALATE:** push + email + a page (PagerDuty / Telegram call) to the
  on-call human. The page repeats every 30 minutes until acknowledged.
  Automated position changes are frozen on ESCALATE.

### 4.2 Dedup — the rule that keeps the loop usable
Every alert is keyed by (signal id, day, direction). The same key may fire
at most ONCE per day. A signal that stays above threshold all day does not
re-alert; instead the 07:25 UTC briefing carries a single line: "P1 still
active, unchanged since 07:15 UTC". A signal that clears and re-fires gets a
new alert only if at least 4 hours have passed since the last one for that
key — this is the cooldown. The alert log is append-only and is the first
thing the next day's run reads.

### 4.3 Alert anatomy — every alert carries the same five fields
1. Signal id and name (e.g. P1 Breakout). 2. The numbers (value vs
   threshold). 3. The corroboration (met / not met, with its numbers).
4. The posture score contribution. 5. What to do (the action line from §3).
An alert without all five fields is a bug, not an alert.

---

## 5. The loop that survives a quiet Sunday AND a violent day

### 5.1 The quiet Sunday
A Sunday with 0–1 points is the normal case, not a failure. The loop still
runs all seven steps, still writes the briefing ("QUIET — no signals fired,
volume 0.8x average, TPS 2,900, funding +0.01%"), and still archives the
snapshots. Two things the quiet day is FOR: (a) it refreshes the 30-day
rolling baselines, so thresholds stay honest; (b) it proves the loop is
alive — a missing briefing is itself an alert (the run watchdog pages if
no briefing file exists by 07:35 UTC). The worst quiet-day failure is
silence mistaken for calm. The loop never goes silent.

### 5.2 The violent day
A day that opens with a 12% gap, funding at +0.09%, and failed-tx share at
40% is three signals at once (P3, C3, S1). The loop does not panic and does
not improvise: it runs the same seven steps, scores the same way (P3 = 2,
C3 = 2, S1 = 1 → 5 points → ACT, one point short of ESCALATE), and the
C3 network-stress rule downgrades the price signals to "suspect" in the
briefing. The loop then switches to intraday mode: re-run steps 0–4 every
30 minutes instead of once a day, with the same thresholds and the same
dedup keys, until two consecutive runs score 1 or less. It never widens a
threshold mid-day to make the noise stop, and it never fires the same key
twice because the market is loud.

### 5.3 The weekly review (every Monday 07:30 UTC)
- Which thresholds fired, and how many were false positives (price
  reversed within 24h without corroboration holding)?
- Any threshold that fired 3+ times in a week with no follow-through gets
  tightened by 20% the next Monday; any threshold that never fired in
  30 days gets loosened by 20% — thresholds are tuned on evidence, on a
  schedule, never in the heat of a move.
- The 30-day rolling store is pruned to 90 days; older data is archived
  cold, never deleted silently.

---

## 6. A worked day — what the briefing actually looks like

> **Daily Solana Briefing — 2026-12-08 (QUIET, 1 point)**
> Price: SOL $142.30 (+1.8% 24h), volume 0.9x 30-day avg. Binance vs
> Coinbase spread 0.04% — data clean. Funding +0.012% (neutral).
> Chain: TPS 3,100, failed-tx share 14%, active addresses 1.9M. TVL
> $9.8B (+0.4%). DEX volume $2.1B. No exchange inflow above 100k SOL.
> Sentiment: X mentions 165/hour (baseline), Galaxy Score 61.
> Signals: S1 attention spike — NOT fired (mentions below 400/hour).
> C2 TVL rotation — 1 point: Kamino TVL +5.4% of chain TVL, DEX volume
> in Kamino pools +58% day-on-day (corroboration met).
> Posture: QUIET. Action: none. Next run 07:00 UTC tomorrow.

The same format on a violent day would read ACT or ESCALATE, list every
firing signal with its numbers, and say exactly what is frozen and what
is not. The format never changes; only the numbers do.

---

## 7. Failure modes the formula plans for

- **A source dies:** STALE flag, last good value carried, briefing labelled
  STALE, human paged after 3 consecutive days. The run never stops.
- **A threshold is gamed:** a single whale inflow is never enough alone —
  every signal needs corroboration from a second, independent source.
- **The judge's nightmare — a formula that fires every day:** if the loop
  scores ACT or higher more than 3 days in a week, the thresholds are
  wrong, not the market. Tighten on Monday per §5.3.
- **The opposite nightmare — a formula that never fires:** a threshold that
  never fires in 30 days is decoration. Loosen on Monday per §5.3.
- **The model is wrong:** model outputs are the LAST input and never a
  trigger on their own. Price, chain, and sentiment can overrule the model;
  the model can never overrule price, chain, and sentiment together.

---

## 8. The formula in one paragraph

Every day at 06:55 UTC, read price, then chain, then sentiment, then
models; score what you find against thresholds written down last Monday;
raise an alert only when a signal and its corroboration both fire; send
each alert once per day to the channel its severity deserves; file
everything; and on Monday, tune the thresholds on the evidence. A loop
that does this every day — quiet Sunday or violent Monday — is a research
desk. Anything less is a news feed with opinions.

`;


const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? ".";
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "entry.txt"), ENTRY, "utf8");
console.log(`Wrote ${join(outDir, "entry.txt")} (${ENTRY.length} chars)`);
