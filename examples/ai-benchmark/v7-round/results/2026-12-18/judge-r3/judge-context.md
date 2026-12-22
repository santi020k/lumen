# Judge session: judge-r3

- Claude Code: 2.1.332 (Claude Code)
- Model: `claude-opus-5-5`, effort `high`, budget 10 USD
- Working folder: `$JUDGE_TMP/orbit-review.5lNRBw` (a copy of `$BENCH_ROOT/judge-r3/blind`, deleted after the session)
- Tools: Read and Glob; no MCP servers, no settings (`--setting-sources ""`), no slash commands
- Denied: Read(/$BENCH_ROOT/**), Glob(/$BENCH_ROOT/**), Read(/$LUMEN_REPO/**), Glob(/$LUMEN_REPO/**), Read(~/.claude/**), Glob(~/.claude/**)
- Apps: A, B, C

## Arguments (the prompt follows as the last argument)

```json
[
 "--print",
 "--no-session-persistence",
 "--strict-mcp-config",
 "--mcp-config",
 "$BENCH_ROOT/judge-r3/mcp-empty.json",
 "--setting-sources",
 "",
 "--disable-slash-commands",
 "--model",
 "claude-opus-5-5",
 "--effort",
 "high",
 "--max-budget-usd",
 "10",
 "--tools",
 "Read,Glob",
 "--permission-mode",
 "default",
 "--add-dir",
 "$JUDGE_TMP/orbit-review.5lNRBw",
 "--allowedTools",
 "Read",
 "Glob",
 "--disallowedTools",
 "Read(/$BENCH_ROOT/**)",
 "Glob(/$BENCH_ROOT/**)",
 "Read(/$LUMEN_REPO/**)",
 "Glob(/$LUMEN_REPO/**)",
 "Read(~/.claude/**)",
 "Glob(~/.claude/**)",
 "--output-format",
 "stream-json",
 "--verbose"
]
```

## Files in the review folder

```text
e39bcf1f72d95636  A/fleet-1440-dark.png
ba6a0dc3ab409f37  A/fleet-1440-light.png
0aed2de5233c8fb1  A/fleet-390-dark.png
d14cc43b233b2eaa  A/fleet-390-light.png
74f59b149bb567cb  A/overview-1440-dark.png
7c207db71e442db3  A/overview-1440-light.png
d58dcb97df73ee04  A/overview-390-dark.png
ddbd2aa908278864  A/overview-390-light.png
732b2d11e3450b00  A/schedule-dialog-1440-dark.png
8910872613d698fb  A/schedule-dialog-1440-light.png
4241bffe8d629d92  A/settings-1440-dark.png
8fa16468a72618f7  A/settings-1440-light.png
a0801c25af19c0dd  B/fleet-1440-dark.png
8a6451fa826e63f5  B/fleet-1440-light.png
4044238e9cfadbb0  B/fleet-390-dark.png
3780a1d7be7e4f39  B/fleet-390-light.png
6ef02f769d856a56  B/overview-1440-dark.png
d0de7e2980ea06c6  B/overview-1440-light.png
b8ada592d66aee55  B/overview-390-dark.png
8fe5700b9f20b531  B/overview-390-light.png
3801df8bae7ea94c  B/schedule-dialog-1440-dark.png
99c14fead1dfa6bb  B/schedule-dialog-1440-light.png
be7ac408f0a10c4e  B/settings-1440-dark.png
5c78be0a5aef1390  B/settings-1440-light.png
9915704e89d226b2  C/fleet-1440-dark.png
bc72222f7c41a20b  C/fleet-1440-light.png
345fab3ab33088cc  C/fleet-390-dark.png
fb112649a45c3023  C/fleet-390-light.png
6b3556051eb3fc00  C/overview-1440-dark.png
482462a17ccaf0ef  C/overview-1440-light.png
e0e6545628cc54ba  C/overview-390-dark.png
47763ac4d0410684  C/overview-390-light.png
cf1596e83ce5e2b7  C/schedule-dialog-1440-dark.png
12ba3d551cae7a96  C/schedule-dialog-1440-light.png
089264a11e8c46dd  C/settings-1440-dark.png
b2600ebd8efb893a  C/settings-1440-light.png
06ca081f3ad00dfe  spec.md
```

## Prompt

```text
You are reviewing screenshots of several builds of the same web app. Your working folder holds `spec.md` and one
folder per app, named with a letter: A, B, C. The letters were assigned in a random order. Different builders
made the apps from the same written spec and seed data; you are not told how any of them were built, and it isn't
part of the review. Don't try to work out which tools or libraries an app uses, and don't reward or penalize a
look because it resembles a known design system. Judge only what the screenshots show.

1. Read `spec.md`.
2. For each app folder, read every screenshot it contains, and its `missing.txt` if there is one. A missing
   screenshot counts against the criteria it would have shown.
3. Score each app on its own against the anchors below before comparing apps. Use the whole scale, and give equal
   scores when apps are equally good.
4. Then rank the apps and pick the one you would ship.

Use only the Read and Glob tools, and only on files in your working folder. Don't open anything outside it.

## Criteria (each scored 1 to 10)

- `visualPolish`: typography, spacing rhythm, alignment, color use, and how finished the components look (buttons,
  inputs, badges, tables, dialogs, progress bars, avatars).
- `layoutHierarchy`: clear page structure at 1440 px: headings, grouping, what draws the eye first, use of the
  width, and scannable tables and lists.
- `consistency`: the same component styles, spacing, colors and type scale across Overview, Fleet, Settings and the
  dialog, so the pages read as one product.
- `mobile`: the 390 px screenshots: nothing clipped, overlapping or cut mid-word, no horizontal overflow, a table
  that adapts sensibly, readable text and comfortable tap targets.
- `darkMode`: the dark screenshots: legible contrast, no light-theme leftovers, a coherent palette, and status
  colors that still read.
- `specCompleteness`: the visible requirements in `spec.md` that the screenshots show, such as the four stat tiles,
  health bars for every satellite, the safe-mode banner naming Nimbus-4 and Quill, the passes timeline, alerts with
  severity badges and initials avatars, the Fleet table columns, search, status filter and battery sorting controls,
  the dialog's fields, the Queued commands list, and the Settings tabs. Correct seed values count.

Anchors for every criterion: 10 means a polished product a design team would ship without changes; 8 a strong
result with small flaws; 6 acceptable with visible rough edges; 4 clearly unfinished or with a significant defect;
2 broken or mostly missing; 1 nothing usable to judge.

## Answer

Reply with one JSON object and nothing else: no Markdown fence and no text before or after it. Use this shape:

{
  "apps": {
    "A": {
      "scores": { "visualPolish": 7, "layoutHierarchy": 7, "consistency": 7, "mobile": 7, "darkMode": 7, "specCompleteness": 7 },
      "issues": ["Up to five specific problems you saw, each naming the screenshot"],
      "rationale": "One paragraph explaining the scores, citing what you saw in named screenshots."
    }
  },
  "ranking": ["A", "B"],
  "best": "A",
  "bestReason": "One paragraph on why this app is the best overall."
}

Include an entry in `apps` for every letter (A, B, C), list every letter once in `ranking` from best to worst,
and use whole numbers for scores.
```
