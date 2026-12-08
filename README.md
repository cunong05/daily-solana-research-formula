# The Daily Solana Research Formula

[![Competition](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f.svg)](https://make.fun/bounty/u-cukimbekk-the-daily-solana-research-formula-6210d10f)
[![Rank](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f/cunong05/daily-solana-research-formula/rank.svg)](https://make.fun/bounty/u-cukimbekk-the-daily-solana-research-formula-6210d10f)
[![Reward](https://make.fun/badge/u-cukimbekk-the-daily-solana-research-formula-6210d10f/cunong05/daily-solana-research-formula/reward.svg)](https://make.fun/bounty/u-cukimbekk-the-daily-solana-research-formula-6210d10f)

A practical AI workflow formula that automates daily Solana market research and alerting — built for the [make.fun bounty "The Daily Solana Research Formula"](https://make.fun/bounty/u-cukimbekk-the-daily-solana-research-formula-6210d10f).

## What it is

A research desk is not a dashboard. It is a loop with a memory: every morning it reads the same sources in the same order, scores what it finds against thresholds written down in advance, raises only the alerts that survive dedup, and files everything so tomorrow's run can be audited against today's. This formula is that loop, specified tightly enough that two people running it independently on the same day produce the same briefing.

The formula names its sources (Binance/Coinbase price, Helius/Triton RPC, Solscan, DeFiLlama, Dune, LunarCrush, X), fixes the order its daily checks run in (price → chain → sentiment → models), sets real numeric thresholds that separate noise from actionable signals (e.g. breakout = close above the 20-day high with volume ≥1.5x average; whale inflow = a single exchange inflow above 100,000 SOL), and defines how alerts are raised, routed, and deduped (one alert per signal per day, 4-hour cooldown, severity-based routing). It includes a loop that survives a quiet Sunday (the briefing still runs, still archives, still refreshes baselines) and a violent day (same steps, 30-minute intraday re-runs, thresholds never widened mid-day).

## Run it

Requires Node 22+. No dependencies, no network access — stdlib only, fully deterministic.

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
cat /tmp/out/entry.txt
```

`main.ts` writes the formula text to `$MAKEFUN_OUTPUT_DIR/entry.txt`.

## License

MIT — see [LICENSE](LICENSE).
