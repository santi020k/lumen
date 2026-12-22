# Judge session: judge-r2

- Claude Code: 2.1.332 (Claude Code)
- Model: `claude-opus-5-5`, effort `high`, budget 10 USD
- Working folder: `$JUDGE_TMP/orbit-review.my9GmO` (a copy of `$BENCH_ROOT/judge-r2/blind`, deleted after the session)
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
 "$BENCH_ROOT/judge-r2/mcp-empty.json",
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
 "$JUDGE_TMP/orbit-review.my9GmO",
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
2e1c8de83cfcc31b  A/fleet-1440-dark.png
be2169dfaaae932e  A/fleet-1440-light.png
1bb1e28512d3c2db  A/fleet-390-dark.png
402ea1ef26699dd3  A/fleet-390-light.png
7b0c67030e6fb468  A/overview-1440-dark.png
41b5621212a3f477  A/overview-1440-light.png
cf11c0ff1c6093c2  A/overview-390-dark.png
734846b8cb290394  A/overview-390-light.png
ebb18e423e388a56  A/schedule-dialog-1440-dark.png
cfa015d647a5cb44  A/schedule-dialog-1440-light.png
c53a501dca3d0cae  A/settings-1440-dark.png
705379a501aee920  A/settings-1440-light.png
112c2faabed222a0  B/fleet-1440-dark.png
645658cf9239ca92  B/fleet-1440-light.png
47af7fa99edc857e  B/fleet-390-dark.png
b5261570cc96034e  B/fleet-390-light.png
15f4b902814f2296  B/overview-1440-dark.png
048eca2a893706ae  B/overview-1440-light.png
adc54fc8a4e88152  B/overview-390-dark.png
de6ad5c129ad6c10  B/overview-390-light.png
f5155c90ceb2e95a  B/schedule-dialog-1440-dark.png
445dedec147cd59e  B/schedule-dialog-1440-light.png
17539e140ba13669  B/settings-1440-dark.png
2d4b8e8a37cc54ca  B/settings-1440-light.png
429f6922888d7df7  C/fleet-1440-dark.png
21d620a690c12145  C/fleet-1440-light.png
20efb19c9b52766a  C/fleet-390-dark.png
9f7e415ac54844b1  C/fleet-390-light.png
ee0f2b0f9b895726  C/overview-1440-dark.png
1fcf250a9b81c7a6  C/overview-1440-light.png
5750ad62073a5ef7  C/overview-390-dark.png
4b728aba57a5a978  C/overview-390-light.png
f2d0c6c8c134a1e4  C/schedule-dialog-1440-dark.png
514ecb1dc97c852e  C/schedule-dialog-1440-light.png
5db10848edf851a6  C/settings-1440-dark.png
ee2a3196090583b8  C/settings-1440-light.png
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
