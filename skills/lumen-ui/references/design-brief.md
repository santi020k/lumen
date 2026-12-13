# Develop a web design brief

## Read the site

1. Read the user's goal, existing product or brand guidance and any project brief, including
   `docs/design-brief.md`. Identify the audience, the first decision and what must stay familiar.
2. On an existing site, inspect the target and a related page at wide and narrow widths when
   available. Trace what draws the eye first, how the main action is reached and what changes
   when columns fold. Look for repeated choices across pages and exceptions tied to a task.
3. Trace those choices to the app's layout, CSS and component props. Record the actual type
   hierarchy, spacing, grid, image treatment, density and use of color or motion that matter.
   Cite a route, selector or source path. Separate rendered observations from source inferences.
4. Inspect supplied URLs, screenshots or designs alongside the product. For each relevant cue,
   name what it helps people do and how to adapt it to the real content. A single screenshot
   leaves interactions and other widths unknown. Note unavailable evidence and label assumptions.

## Choose a direction

When layout is open, compare two arrangements using the same content, actions and colors. Pick
the one that makes the first task easiest. Keep familiar controls and use public Lumen components
and semantic tokens.

These directions are starting points for composition. They work across themes and palettes.
Use the installed contract for preset names and component values.

| Direction  | A useful starting point                                                          | Example to inspect                                                                            |
| ---------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| Swiss      | Align a bold title, numbered sections and short labels to a shared grid.         | [Project index and plans](https://lumen.santi020k.com/guides/design-challenges/architecture)  |
| Editorial  | Lead with one story, a readable text measure and captions beside the work.       | [Issue and essays](https://lumen.santi020k.com/guides/design-challenges/magazine)             |
| Cinematic  | Give one scene room, keep the action legible and preserve the subject on phones. | [Last train and walking routes](https://lumen.santi020k.com/guides/design-challenges/travel)  |
| Industrial | Group specifications under ruled headings and align quantities with units.       | [Quote freshness and recovery](https://lumen.santi020k.com/guides/design-challenges/terminal) |
| Boutique   | Pair a single product detail with generous space, price and a clear next step.   | [Finishes and dimensions](https://lumen.santi020k.com/guides/design-challenges/furniture)     |
| Playful    | Vary illustration scale and rhythm while keeping controls easy to predict.       | [Reel and credits](https://lumen.santi020k.com/guides/design-challenges/portfolio)            |
| Utility    | Lead with the current task, compact rows and actions beside each record.         | [Menu and last seating](https://lumen.santi020k.com/guides/design-challenges/restaurant)      |

Borrow a decision that helps the user's task. For example, compare the motion portfolio with
the [festival timetable](https://lumen.santi020k.com/guides/design-challenges/festival). Both
use bold graphics. One lets people play the work, while the other keeps the times still for scanning.
Each example includes its brief, Astro source and any required sample images.

## Check the layout with real content

Replace uniform placeholders with representative titles, uneven counts and missing images.
Try a narrow column and enlarged text. See the
[component stress guide](https://lumen.santi020k.com/guides/component-stress) for examples.

- Three equal cards can help people compare three plans. Align prices and features, then try
  a fourth plan and a longer name. If every plan has a badge, check which distinction still
  matters to a buyer.
- On a festival schedule, a large hero and animated entrances for each act can slow the search
  for the next start time. Try a compact `PageHeader` and rows ordered by time. Give the poster
  more space on the festival homepage where visitors discover the lineup.

## Keep a reusable brief

For a one-off change, keep the decisions in the response. When requested or useful across pages,
update the relevant section of the project's existing design documentation. Preserve unrelated
work and agreed decisions. Create `docs/design-brief.md` only if the project has no better home.
Keep proposed changes separate from observations and accepted choices.

Start from the [design playground](https://lumen.santi020k.com/guides/design-playground) Markdown
export or the example below. Replace all sample details with project evidence and goals.

```markdown
# Festival program

## Audience and task

Visitors on foot need to find the next performance and its venue.

## Existing design

On /artists at phone width, each act has a linked title and venue.
The app's schedule.css uses tabular figures for times. Keep the title links and time format.

## Direction

I propose a Utility layout led by start time so people can scan successive shows.
On wide screens align times in one column. On phones put each time above the linked
act and keep the venue with it. Reuse Link and Stack with the current palette.

## Verification

Can a visitor find the next venue with a long act name at phone width?
Check keyboard order, focus and both themes. Record what remains unverified.
```

Revisit the brief on the next screen. Check the implementation against the task and the
[rendered evidence](verification.md#rendered-evidence) before reporting what worked.
