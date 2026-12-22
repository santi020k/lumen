Runs: r1, r2, r3. Each cell is the median (lowest–highest) over the runs that produced a value.

| Metric | `vanilla` | `lumen6` | `lumen7` | `lumen7-next` |
| --- | ---: | ---: | ---: | ---: |
| **Usage** |  |  |  |  |
| Cost (CLI estimate) | $0.52 ($0.52–$0.53) | $0.83 ($0.76–$0.86) | $0.62 ($0.61–$0.70) | $0.69 ($0.64–$0.70) |
| Total tokens | 243k (234k–256k) | 1469k (1450k–1670k) | 965k (828k–1424k) | 992k (905k–1018k) |
| Cache reads | 168k (158k–178k) | 1357k (1316k–1549k) | 869k (728k–1320k) | 886k (806k–908k) |
| Cache writes | 42.5k (42.1k–43.5k) | 88.7k (82.4k–103k) | 77.8k (69.8k–79.4k) | 76.5k (71.6k–82.4k) |
| Uncached input | 14 (14–16) | 44 (40–46) | 32 (28–40) | 32 (30–32) |
| Output tokens | 33.9k (33.3k–34.2k) | 31.6k (29.6k–31.8k) | 24.9k (22.3k–25.4k) | 27.6k (27.5k–29.6k) |
| Model requests | 7 (7–8) | 22 (20–23) | 16 (14–20) | 16 (15–16) |
| Peak context per request | 47.7k (47.3k–48.7k) | 98.8k (92.6k–103k) | 80.0k (77.8k–89.6k) | 82.4k (81.8k–86.7k) |
| Turns | 12 (12–16) | 34 (33–39) | 27 (27–34) | 29 (27–29) |
| Tool calls | 11 (11–15) | 32 (31–37) | 25 (25–32) | 27 (25–27) |
| Tool call of first Write or Edit | 3 (3–4) | 19 (16–19) | 13 (12–13) | 15 (14–15) |
| MCP calls | 0 | 8 (7–10) | 7 (5–9) | 6 (5–7) |
| MCP result characters | 0 | 76.0k (64.2k–92.1k) | 64.3k (52.6k–85.0k) | 62.0k (53.9k–65.0k) |
| Skill loads | 0 | 1 | 1 | 1 |
| Calls touching node_modules | 0 | 5 (4–8) | 1 (0–4) | 3 (2–5) |
| node_modules result characters | 0 | 19.7k (4.0k–25.7k) | 247 (0–18.4k) | 1.2k (228–5.4k) |
| Lumen CLI commands | 0 | 0 | 0 (0–1) | 0 (0–1) |
| Wall time (min) | 3.1 (3.1–3.1) | 3.1 (3–3.2) | 2.5 (2.2–2.6) | 2.8 (2.7–3.3) |
| **Result** |  |  |  |  |
| Builds passing (count) | 3/3 | 3/3 | 3/3 | 3/3 |
| Checks passed (of 24) | 24 | 24 | 24 | 24 |
| Protected files changed | 0 | 0 | 0 | 0 |
| axe violation nodes, both themes | 0 | 0 | 0 | 0 |
| axe nodes, light | 0 | 0 | 0 | 0 |
| axe nodes, dark | 0 | 0 | 0 | 0 |
| Horizontal overflow (px) | 0 | 0 | 0 | 0 |
| Mid-word breaks | 6 (0–6) | 0 (0–1) | 0 | 0 |
| Verifier errors (runtime or navigation) | 0 | 0 | 0 | 0 |
| Source lines (TS + CSS) | 1341 (1335–2002) | 1163 (1043–1166) | 944 (667–968) | 863 (756–893) |
| TS/TSX lines | 1079 (1066–1133) | 968 (923–979) | 768 (618–816) | 806 (711–836) |
| Hand-written CSS lines | 269 (262–869) | 184 (120–198) | 152 (49–176) | 57 (45–57) |
| JS gzip | 73.6 KB (73.5 KB–74.1 KB) | 89.7 KB (89.0 KB–90.3 KB) | 91.7 KB (90.8 KB–586.4 KB) | 91.4 KB (91.1 KB–92.6 KB) |
| CSS gzip | 3.2 KB (3.2 KB–3.2 KB) | 20.9 KB (18.8 KB–21.2 KB) | 23.7 KB (23.3 KB–81.6 KB) | 22.0 KB (21.6 KB–22.4 KB) |
| **Consistency (distinct values at 1440 light; fewer is more consistent)** |  |  |  |  |
| Distinct colors | 9 | 7 (7–9) | 8 (7–10) | 8 (8–10) |
| Distinct backgrounds | 12 (11–16) | 17 (16–18) | 14 (13–14) | 17 (14–18) |
| Distinct fontSizes | 9 (7–10) | 9 (8–9) | 8 (8–9) | 9 (8–9) |
| Distinct fontWeights | 4 | 6 | 7 (6–7) | 6 (6–7) |
| Distinct radii | 6 (4–6) | 6 | 6 | 6 |
| Distinct shadows | 0 (0–2) | 5 | 5 | 5 |
| Distinct spacing | 14 (10–16) | 13 (13–14) | 13 (13–14) | 13 (13–14) |
| Distinct buttons | 5 | 6 | 6 (6–8) | 6 |
| Distinct fields | 2 (1–2) | 1 | 1 | 1 |
| **Blind review (1 to 10)** |  |  |  |  |
| Visual polish | 7 (6–7) | 7 (7–8) | 7 (7–8) | n/a |
| Layout hierarchy | 8 (7–8) | 8 (7–8) | 8 (7–8) | n/a |
| Consistency | 7 (7–8) | 8 (6–9) | 8 (8–9) | n/a |
| Mobile | 7 (6–8) | 7 (7–8) | 8 | n/a |
| Dark mode | 8 (7–8) | 8 | 8 | n/a |
| Spec completeness | 9 (8–9) | 9 | 9 (8–9) | n/a |
| Mean review score | 7.7 (6.8–8) | 7.8 (7.3–8.3) | 8 (7.7–8.3) | n/a |
| Review rank | 2 (2–3) | 3 (1–3) | 1 (1–2) | n/a |

Checks passed, by check, across runs:

| Check | `vanilla` | `lumen6` | `lumen7` | `lumen7-next` |
| --- | ---: | ---: | ---: | ---: |
| nav-desktop | 3/3 | 3/3 | 3/3 | 3/3 |
| nav-mobile | 3/3 | 3/3 | 3/3 | 3/3 |
| theme-toggle | 3/3 | 3/3 | 3/3 | 3/3 |
| mobile-drawer-trap | 3/3 | 3/3 | 3/3 | 3/3 |
| mobile-drawer-escape | 3/3 | 3/3 | 3/3 | 3/3 |
| mobile-drawer-restore | 3/3 | 3/3 | 3/3 | 3/3 |
| overview-safe-mode-banner | 3/3 | 3/3 | 3/3 | 3/3 |
| overview-health-bars | 3/3 | 3/3 | 3/3 | 3/3 |
| fleet-search | 3/3 | 3/3 | 3/3 | 3/3 |
| fleet-empty-clear | 3/3 | 3/3 | 3/3 | 3/3 |
| fleet-status-filter | 3/3 | 3/3 | 3/3 | 3/3 |
| fleet-battery-sort | 3/3 | 3/3 | 3/3 | 3/3 |
| schedule-dialog-validation | 3/3 | 3/3 | 3/3 | 3/3 |
| schedule-dialog-focus-trap | 3/3 | 3/3 | 3/3 | 3/3 |
| schedule-dialog-escape | 3/3 | 3/3 | 3/3 | 3/3 |
| schedule-dialog-focus-restored | 3/3 | 3/3 | 3/3 | 3/3 |
| schedule-command-toast-queue | 3/3 | 3/3 | 3/3 | 3/3 |
| row-menu-keyboard | 3/3 | 3/3 | 3/3 | 3/3 |
| details-panel-escape | 3/3 | 3/3 | 3/3 | 3/3 |
| pause-contact | 3/3 | 3/3 | 3/3 | 3/3 |
| settings-tabs-keyboard | 3/3 | 3/3 | 3/3 | 3/3 |
| alert-switches | 3/3 | 3/3 | 3/3 | 3/3 |
| density-spacing | 3/3 | 3/3 | 3/3 | 3/3 |
| profile-save | 3/3 | 3/3 | 3/3 | 3/3 |

Blind review: 9 apps in 3 review(s), picked as best overall: `vanilla` 0, `lumen6` 1, `lumen7` 2, `lumen7-next` 0. Picks: r1 / `lumen6`, r2 / `lumen7`, r3 / `lumen7`.
