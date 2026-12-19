You are reviewing screenshots of several builds of the same web app. Your working folder holds `spec.md` and one
folder per app, named with a letter: {{LETTERS}}. The letters were assigned in a random order. Different builders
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

Include an entry in `apps` for every letter ({{LETTERS}}), list every letter once in `ranking` from best to worst,
and use whole numbers for scores.
