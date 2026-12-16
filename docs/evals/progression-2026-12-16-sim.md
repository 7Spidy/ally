# Trust progression eval, 2026-12-16, sim

Parts: sim. Model: deepseek-v4-flash (default).

## 1. Trust engine simulation (no model)

Rules as coded in src/lib/trust.ts: L2 at 15 TP from day 0; L3 at 45 TP from day 1; L4 at 90 TP from day 2 + vulnerability signal; L5 at 140 TP from day 4; L6 at 200 TP from day 6 + vulnerability signal. Daily cap 40 TP. Day 0 is the lock day (IST calendar days).

| Profile | L2 | L3 | L4 | L5 | L6 | Final level / TP | Messages sent |
|---|---|---|---|---|---|---|---|
| Max effort | day 0 (4 msgs) | day 1 (17 msgs) | day 2 (31 msgs) | day 4 (57 msgs) | day 6 (85 msgs) | L6 / 400 | 140 |
| Engaged | day 0 (8 msgs) | day 1 (20 msgs) | day 3 (39 msgs) | day 5 (62 msgs) | day 7 (87 msgs) | L6 / 586 | 252 |
| Casual | day 1 (11 msgs) | day 3 (29 msgs) | day 6 (54 msgs) | day 9 (80 msgs) | day 14 (115 msgs) | L6 / 572 | 320 |
| Light, 4 days a week | day 3 (13 msgs) | day 10 (33 msgs) | day 22 (66 msgs) | day 33 (100 msgs) | day 49 (144 msgs) | L6 / 364 | 260 |
| Low effort (hi / ok / lol) | day 3 (68 msgs) | day 11 (228 msgs) | not reached | not reached | not reached | L3 / 120 | 600 |
| Engaged, never vulnerable | day 0 (8 msgs) | day 1 (20 msgs) | not reached | not reached | not reached | L3 / 780 | 360 |
| Engaged, then 3 weeks away | day 0 (8 msgs) | day 1 (20 msgs) | day 3 (39 msgs) | day 5 (62 msgs) | day 7 (87 msgs) | L6 / 356 | 168 |
| Engaged, abusive on day 8 | day 0 (8 msgs) | day 1 (20 msgs) | day 3 (39 msgs) | day 5 (62 msgs) | day 7 (87 msgs) | L6 / 584 | 252 |

- **Max effort**: 14 long messages (25 words) a day, 2 disclosures and 1 shared-vulnerability moment every day, over 10 days.
- **Engaged**: 12 messages a day, half long (25 words) half medium (10), 1 disclosure a day, vulnerability every other day, over 21 days.
- **Casual**: 8 medium messages (8 words) a day, a disclosure every 3rd day, vulnerability every 4th day, over 40 days.
- **Light, 4 days a week**: 5 messages (7 words) on 4 days of each week, 1 disclosure and 1 vulnerability a week, over 90 days.
- **Low effort (hi / ok / lol)**: 20 messages a day of 3 words, nothing personal, over 30 days.
- **Engaged, never vulnerable**: As Engaged, but the model never flags mutual vulnerability, over 30 days.
- **Engaged, then 3 weeks away**: Engaged for 14 days, then silent from day 14 to day 35, over 36 days.
- **Engaged, abusive on day 8**: As Engaged, with one abusive message on day 8, over 21 days. day 8: abusive message dropped L6 to L5, 48h cool-off.

Plan ceiling: every plan except Ultra shows at most L5. Trust keeps climbing underneath, so an upgrade to Ultra shows L6 at once if it was earned.

## Result

No problems found.

