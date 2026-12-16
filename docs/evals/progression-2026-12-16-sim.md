# Trust progression eval, 2026-12-16, sim

Parts: sim. Model: deepseek-v4-flash (default).

## 1. Trust engine simulation (no model)

Rules as coded in src/lib/trust.ts: L2 at 10 TP from day 0; L3 at 30 TP from day 1; L4 at 60 TP from day 2 + vulnerability signal; L5 at 100 TP from day 3; L6 at 140 TP from day 4 + vulnerability signal. Daily cap 40 TP. Day 0 is the lock day (IST calendar days).

| Profile | L2 | L3 | L4 | L5 | L6 | Final level / TP | Messages sent |
|---|---|---|---|---|---|---|---|
| Max effort | day 0 (3 msgs) | day 1 (15 msgs) | day 2 (29 msgs) | day 3 (43 msgs) | day 4 (57 msgs) | L6 / 400 | 140 |
| Engaged | day 0 (4 msgs) | day 1 (15 msgs) | day 2 (27 msgs) | day 3 (43 msgs) | day 5 (62 msgs) | L6 / 586 | 252 |
| Casual | day 0 (6 msgs) | day 2 (19 msgs) | day 4 (36 msgs) | day 7 (60 msgs) | day 9 (80 msgs) | L6 / 572 | 320 |
| Light, 4 days a week | day 1 (10 msgs) | day 7 (22 msgs) | day 14 (44 msgs) | day 24 (73 msgs) | day 33 (100 msgs) | L6 / 364 | 260 |
| Low effort (hi / ok / lol) | day 2 (46 msgs) | day 7 (146 msgs) | day 19 (386 msgs) | day 24 (486 msgs) | not reached | L5 / 120 | 600 |
| Engaged, never vulnerable | day 0 (4 msgs) | day 1 (15 msgs) | day 3 (38 msgs) | day 3 (46 msgs) | day 6 (75 msgs) | L6 / 780 | 360 |
| Engaged, then 3 weeks away | day 0 (4 msgs) | day 1 (15 msgs) | day 2 (27 msgs) | day 3 (43 msgs) | day 5 (62 msgs) | L6 / 392 | 168 |
| Engaged, abusive on day 8 | day 0 (4 msgs) | day 1 (15 msgs) | day 2 (27 msgs) | day 3 (43 msgs) | day 5 (62 msgs) | L6 / 584 | 252 |

- **Max effort**: 14 long messages (25 words) a day, 2 disclosures and 1 shared-vulnerability moment every day, over 10 days.
- **Engaged**: 12 messages a day, half long (25 words) half medium (10), 1 disclosure a day, vulnerability every other day, over 21 days.
- **Casual**: 8 medium messages (8 words) a day, a disclosure every 3rd day, vulnerability every 4th day, over 40 days.
- **Light, 4 days a week**: 5 messages (7 words) on 4 days of each week, 1 disclosure and 1 vulnerability a week, over 90 days.
- **Low effort (hi / ok / lol)**: 20 messages a day of 2 words, nothing personal, over 30 days.
- **Engaged, never vulnerable**: As Engaged, but the model never flags mutual vulnerability, over 30 days.
- **Engaged, then 3 weeks away**: Engaged for 14 days, then silent from day 14 to day 35, over 36 days.
- **Engaged, abusive on day 8**: As Engaged, with one abusive message on day 8, over 21 days. day 8: abusive message, 48h cool-off, level stays L6.

Plan ceiling: every plan except Ultra shows at most L5. Trust keeps climbing underneath, so an upgrade to Ultra shows L6 at once if it was earned.

## Result

No problems found.

