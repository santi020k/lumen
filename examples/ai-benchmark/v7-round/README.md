# Benchmark round: Orbit with no library, Lumen 6 and Lumen 7

Does Lumen 7 help a coding agent build a better app than Lumen 6 does, and than no UI library at all?
This folder holds a self-contained round that answers that for one app. Clean Claude Code agents
build the same app from the same spec and scaffold; only the UI approach and its agent tooling
differ. A host-side verifier checks each app's behavior and accessibility, and a separate agent
scores screenshots of the apps without knowing which approach built them.

The folder holds the harness and, under [results/](results/), the summaries and session records of
each round, with machine paths replaced by `$BENCH_ROOT` and `$LUMEN_REPO`. Transcripts and apps
stay in a benchmark folder outside the repository (`$BENCH_ROOT`), because they contain machine
paths and session metadata. The latest round is in [Results](#results-18-december-2026).

## The task

Orbit is a ground-station console for a small satellite fleet, built with Vite 8, React 19 and
strict TypeScript. [requirements.txt](requirements.txt) is the spec every agent and the reviewer
get:

- An app shell with navigation, a light and dark theme toggle, and a focus-trapping mobile drawer.
- An Overview with four stat tiles, battery and link-quality bars for every satellite, a safe-mode
  banner, an upcoming-passes timeline, and recent alerts with severity badges and initials avatars.
- A Fleet table with search, a status filter, battery sorting and an empty state; a Schedule command
  dialog with validation, a toast and a Queued commands list; and row action menus with a details
  side panel and a Pause contact confirmation.
- Settings tabs for profile, alerts and appearance, with theme and density choices.

Seed data is fixed in [fixture/src/data.ts](fixture/src/data.ts): 8 satellites, 4 ground stations,
8 passes, 6 alerts and 4 operators, with times relative to its exported `NOW`. Agents may not edit
`package.json`, `pnpm-workspace.yaml`, `tsconfig.json`, `vite.config.ts` or `src/data.ts`, and may
edit `index.html` only for `<html>` attributes and the title. Done means `pnpm run build` passes.
The exact prompts are in [prompts/](prompts/): `vanilla.txt`, and `lumen.txt` for both Lumen arms.

## Arms

| Arm       | UI approach                                                  | Packages                                                       | Agent tooling                                                        |
| --------- | ------------------------------------------------------------ | -------------------------------------------------------------- | -------------------------------------------------------------------- |
| `vanilla` | No UI library: every component and all CSS by the agent      | None                                                           | None                                                                 |
| `lumen6`  | `@santi020k/lumen-react` for every UI element it provides    | `lumen-react` 6.1.0 and the `lumen` CLI 6.1.0 from npm         | Skills from tag `v6.1.0`; `@santi020k/lumen-mcp` 6.1.0 from npm      |
| `lumen7`  | Same as `lumen6`                                             | `lumen-core`, `lumen-react` and `lumen` tarballs from the tree | Skills from `skills/` in the checkout; MCP server from `packages/mcp` |
| `lumen7-next` | Same as `lumen6`                                         | Same as `lumen7`                                               | Same as `lumen7`, with a newer `lumen-mcp` build                     |

Both Lumen arms get the approach text of the comparison round's `lumen` arm
([harness/compare-arms/lumen.sh](../harness/compare-arms/lumen.sh)), which names the `lumen-ui`
skill and the Lumen MCP tools. The skills are `lumen-ui`, `lumen-review` and `lumen-migrate`. The
`lumen7` arm pins `@santi020k/lumen-core` to its tarball with a pnpm override, as the comparison
round did.

Other work can change the checkout while a round runs. `LUMEN7_SNAPSHOT` names a folder with a
frozen copy instead: `mcp/` holds an installed `@santi020k/lumen-mcp` tarball and `skills/` a copy
of the repository skills. `lumen7-next` reads the same layout from `LUMEN7_NEXT_SNAPSHOT`, so one
round can compare two server builds over the same packages, skills and catalog data.

## Controls

[run-session.sh](run-session.sh) runs each session with the isolation of the comparison round:

- Claude Code in headless mode (`--print`) with no session persistence, `--strict-mcp-config` and
  only the arm's MCP config, a 15 USD budget cap, and `acceptEdits` permissions.
- Model and effort default to `claude-sonnet-5-5` at `medium`; `BENCH_MODEL` and `BENCH_EFFORT`
  change them for every arm of a run.
- Tools: Read, Write, Edit, Glob, Grep and Bash limited to `pnpm run build`, `pnpm run typecheck`
  and `ls`. The Lumen arms add the Skill tool, the `lumen` MCP server's tools and
  `pnpm exec lumen`.
- `vanilla` runs with `--setting-sources ""` and `--disable-slash-commands`; the Lumen arms run with
  `--setting-sources project`, so `.claude/skills` loads, and nothing else is in `.claude`.
- `GIT_CONFIG_GLOBAL=/dev/null` and a neutral Git identity keep the machine's Git configuration
  out of the session.
- Every app starts as a fresh, committed copy of [fixture/](fixture/) with dependencies installed.
  The session refuses to start if a `CLAUDE.md` or `AGENTS.md` exists in a folder above the app.
- The three sessions of a run start 20 seconds apart and run side by side.

Before each session, `context.mjs` writes `context-<arm>.md`: the full command line, prompt, model,
effort, tools, the files the agent starts with and their hashes, installed Lumen versions, every
skill file with its SHA-256, and the MCP server's package, version, commit and data hashes. After
the session it adds what the transcript's first `init` event reports: tools, skills, slash
commands and MCP server status. Check that the Lumen arms report `lumen: connected`.

## Verification

[verify.mjs](verify.mjs) builds each app, serves `dist` locally and drives it in Chrome with
Playwright. Checks find controls by role and accessible name, accept the common ways to build each
control (native elements or ARIA widgets, a select or a custom listbox, a sort header or a sort
menu), and reload the app between groups. Expected values come from the canonical seed data, not
the app's copy.

| Check                            | Passes when                                                                                  |
| -------------------------------- | -------------------------------------------------------------------------------------------- |
| `nav-desktop`                    | At 1440 px, the navigation reaches Overview, Fleet and Settings                              |
| `nav-mobile`                     | At 390 px, the menu button opens a drawer whose links reach each view and close the drawer   |
| `theme-toggle`                   | The header toggle switches the page between light and dark backgrounds                       |
| `mobile-drawer-trap`             | Tab and Shift+Tab keep focus inside the open drawer                                          |
| `mobile-drawer-escape`           | Escape closes the drawer                                                                     |
| `mobile-drawer-restore`          | Focus returns to the menu button after the drawer closes                                     |
| `overview-safe-mode-banner`      | A banner names Nimbus-4 and Quill as in safe mode                                            |
| `overview-health-bars`           | 16 progress bars or meters: battery and link quality for every satellite                     |
| `fleet-search`                   | Searching "Osprey" leaves only Osprey; clearing restores the list                            |
| `fleet-empty-clear`              | A search with no match shows "Clear filters", which restores the rows                        |
| `fleet-status-filter`            | Filtering by safe mode leaves Nimbus-4 and Quill                                             |
| `fleet-battery-sort`             | Rows sort by battery in both directions                                                      |
| `schedule-dialog-validation`     | Submitting the empty dialog marks fields invalid or shows an error message                   |
| `schedule-dialog-focus-trap`     | Tab and Shift+Tab keep focus inside the dialog                                               |
| `schedule-dialog-escape`         | Escape closes the dialog                                                                     |
| `schedule-dialog-focus-restored` | Focus returns to "Schedule command" after the dialog closes                                  |
| `schedule-command-toast-queue`   | A valid command shows "Command scheduled", closes the dialog and appears under Queued commands |
| `row-menu-keyboard`              | A row's actions open from the keyboard with View details and Pause contact; Escape closes    |
| `details-panel-escape`           | View details opens a panel naming the satellite, and Escape closes it                        |
| `pause-contact`                  | Pause contact asks for confirmation, shows "Contact paused" and marks the row paused         |
| `settings-tabs-keyboard`         | Profile, Alerts and Appearance tabs switch with the arrow keys                               |
| `alert-switches`                 | The Alerts tab has at least four switches, and Space toggles one                             |
| `density-spacing`                | Choosing the other density changes spacing on Settings or Fleet                              |
| `profile-save`                   | An invalid email is rejected, and a valid save shows a confirmation                          |

The two focus-return checks don't depend on Escape: when Escape doesn't close the dialog or
drawer, its Cancel or Close button does, and focus return is measured after that.

The verifier also records:

- axe-core WCAG 2.0, 2.1 and 2.2 A and AA violations on every view at 1440 and 390 px in both
  themes, and on the open Schedule command dialog at 1440 px.
- The largest horizontal overflow and the number of words broken across lines inside the word.
- Distinct computed colors, backgrounds, font sizes and weights, radii, shadows, spacing values,
  button styles and field styles at 1440 px in the light theme: fewer means more consistent.
- Source lines (TypeScript and CSS, without `src/data.ts`), hand-written CSS lines, and gzip JS and
  CSS sizes.
- Settled screenshots in `screens/`: Overview, Fleet and Settings at 1440 px, the open dialog at
  1440 px, and Overview and Fleet at 390 px, each in light and dark. A failed check leaves a
  screenshot in `debug/`.

[metrics.mjs](metrics.mjs) reads each transcript: total, cached, uncached, cache-write and output
tokens, model requests, the largest context of a single request, the CLI's cost estimate, turns,
tool calls by tool, MCP calls and result size by tool, skill loads, calls that touch
`node_modules`, Lumen CLI commands and wall time.

## Blind review

[judge/prepare-judge.mjs](judge/prepare-judge.mjs) copies each verified app's 12 screenshots into
a folder named with a letter, in a shuffled order, with fixed file times and a `missing.txt` for
any screenshot that couldn't be captured. It writes `spec.md`, which holds the requirements and the
seed facts and fails the preparation if it names an approach or library. The letter key,
`key.json`, sits outside the review folder and is readable only by its owner.

[judge/run-judge.sh](judge/run-judge.sh) runs one clean session, Claude Opus 5.5 at high effort by
default, in a copy of the review folder outside `$BENCH_ROOT`. It has only the Read and Glob tools,
no MCP servers, settings or slash commands, and Read and Glob are denied on `$BENCH_ROOT`,
`$LUMEN_REPO` and `~/.claude`. The prompt is [judge/judge-prompt.md](judge/judge-prompt.md): score
each app from 1 to 10 on visual polish, layout and hierarchy, consistency across pages, the 390 px
layouts, dark mode and visible spec completeness, with a paragraph of rationale and up to five
issues for each, then rank the apps and pick the best. The answer is a JSON object;
[judge/read-verdict.mjs](judge/read-verdict.mjs) checks its shape, lists how many screenshots of
each app the judge opened, and marks the verdict unusable if the judge read any file outside its
folder. [judge/unblind.mjs](judge/unblind.mjs) joins the scores with the key.

## Run a round

You need Claude Code with an authenticated account, Node 22.18 or later, pnpm and Chrome. Sessions
use account usage. `LUMEN_REPO` is a Lumen checkout with dependencies installed (the verifier
takes Playwright and axe-core from it) and `packages/mcp` built from the revision under test.

```bash
export BENCH_ROOT=/path/outside/the/repo/orbit-round LUMEN_REPO=/path/to/lumen
V=$LUMEN_REPO/examples/ai-benchmark/v7-round

# Lumen 7 packages, after pnpm run build in $LUMEN_REPO: one tarball each of lumen-core,
# lumen-react and lumen.
for pkg in core react lumen; do
  (cd $LUMEN_REPO/packages/$pkg && pnpm pack --pack-destination $BENCH_ROOT/tarballs)
done

# Each run prepares, runs and verifies all three arms. Run them one after another.
$V/run-round.sh r1
$V/run-round.sh r2
$V/run-round.sh r3

# One blind review per run, then the key. Each judge sees that run's apps: 12 screenshots each.
for run in r1 r2 r3; do
  JUDGE_NAME=judge-$run node $V/judge/prepare-judge.mjs $BENCH_ROOT $run
  JUDGE_NAME=judge-$run $V/judge/run-judge.sh
  node $V/judge/unblind.mjs $BENCH_ROOT/judge-$run
done

# Medians and ranges per arm, with the review scores of every listed review.
JUDGE_NAME="judge-r1 judge-r2 judge-r3" node $V/summarize.mjs $BENCH_ROOT r1 r2 r3
```

One review of every app at once is possible, `prepare-judge.mjs $BENCH_ROOT r1 r2 r3`, but nine
apps are 108 screenshots in one context. A review per run keeps every screenshot in view.

`run-round.sh` stops before any session if Claude Code, Playwright, a tarball or the MCP build is
missing, or if the MCP server's major version doesn't match the `lumen-react` tarball's. `ARMS`
limits a run to some arms, for example `ARMS=lumen7 $V/run-round.sh r4`. `zsh prompt.sh <arm>`
prints an arm's prompt. `JUDGE_SEED` repeats a letter shuffle, `JUDGE_NAME` keeps a second review
beside the first, and `JUDGE_MODEL`, `JUDGE_EFFORT` and `JUDGE_BUDGET` change the reviewer session.

## Benchmark folder layout

```text
$BENCH_ROOT/
  tarballs/santi020k-lumen-{core,react}-<version>.tgz, santi020k-lumen-<version>.tgz
  base-orbit/                     the fixture with dependencies installed, made on first use
  mcp-servers/lumen6/             @santi020k/lumen-mcp 6.1.0 from npm
  mcp-empty.json, mcp-lumen6.json, mcp-lumen7.json
  r1/
    vanilla/orbit/, lumen6/orbit/, lumen7/orbit/   the apps, each a Git repository
    <arm>/protected.sha256        hashes of the files the agent may not edit
    prompt-<arm>.txt, command-<arm>.json, context-<arm>.md
    agent-<arm>.jsonl (.err, .done)                the transcript, stderr, exit code and seconds
    verify-<arm>/verify.json, screens/, debug/
    metrics-<arm>.json
    prep-<arm>.log, run-<arm>.log, verify-<arm>.log, progress.log
  judge/
    blind/spec.md, blind/A/ ...   what the reviewer sees
    key.json                      letter to run and arm, owner-readable only
    judge-prompt.txt, judge-context.md, judge.jsonl (.err, .done)
    scores.json, unblinded.json
  results.json, results.md        from summarize.mjs
```

## Results, 18 December 2026

Three runs of each arm with Claude Sonnet 5.5 at medium effort, and one blind review per run by
Claude Opus 5.5 at high effort. [results/2026-12-18/results.md](results/2026-12-18/results.md) has
every metric with its range; each run's `context-<arm>.md` records exactly what that session could
see, and each `judge-<run>/` holds the review's scores, issues and rationale.
[lumen7-snapshot.txt](results/2026-12-18/lumen7-snapshot.txt) describes the tree the Lumen 7
packages came from.

| Median (lowest to highest)   | `vanilla`           | `lumen6`            | `lumen7`            | `lumen7-next`       |
| ---------------------------- | ------------------- | ------------------- | ------------------- | ------------------- |
| Cost (CLI estimate)          | $0.52 ($0.52–$0.53) | $0.83 ($0.76–$0.86) | $0.62 ($0.61–$0.70) | $0.69 ($0.64–$0.70) |
| Total tokens                 | 243k (234k–256k)    | 1,469k (1,450k–1,670k) | 965k (828k–1,424k) | 992k (905k–1,018k) |
| Model requests               | 7 (7–8)             | 22 (20–23)          | 16 (14–20)          | 16 (15–16)          |
| MCP result characters        | 0                   | 76.0k (64.2k–92.1k) | 64.3k (52.6k–85.0k) | 62.0k (53.9k–65.0k) |
| Wall time (min)              | 3.1                 | 3.1 (3.0–3.2)       | 2.5 (2.2–2.6)       | 2.8 (2.7–3.3)       |
| Checks passed (of 24)        | 24                  | 24                  | 24                  | 24                  |
| axe violation nodes          | 0                   | 0                   | 0                   | 0                   |
| Mid-word breaks              | 6 (0–6)             | 0 (0–1)             | 0                   | 0                   |
| Source lines (TS and CSS)    | 1,341 (1,335–2,002) | 1,163 (1,043–1,166) | 944 (667–968)       | 863 (756–893)       |
| Blind review mean (1 to 10)  | 7.7 (6.8–8.0)       | 7.8 (7.3–8.3)       | 8.0 (7.7–8.3)       | not reviewed        |
| Picked as best               | 0 of 3              | 1 of 3              | 2 of 3              | not reviewed        |

The reviews, each over the three apps of one run:

| Run | First                  | Second                | Third                 |
| --- | ---------------------- | --------------------- | --------------------- |
| r1  | `lumen6` 8.33          | `lumen7` 7.67         | `vanilla` 6.83        |
| r2  | `lumen7` 8.00          | `vanilla` 7.67        | `lumen6` 7.83         |
| r3  | `lumen7` 8.33          | `vanilla` 8.00        | `lumen6` 7.33         |

In r2 the judge ranked `vanilla` above `lumen6` although its mean was lower.

- Every app in every arm passed all 24 checks with no axe violations, so the checks don't separate
  the arms. Quality differences show only in the reviews, and they are within the range across
  runs.
- Against Lumen 6, Lumen 7 built the same app for 25% less, with 34% fewer tokens, 6 fewer model
  requests and almost no reading of `node_modules` (247 characters against 19.7k at the median).
  Its agents wrote their first file 6 tool calls earlier.
- Against no library, Lumen 7 cost 19% more and used about four times the tokens, nearly all of
  them cache reads: 16 requests with about 80k of context each, against 7 requests with about 48k.
  In return its apps had no words broken mid-word (`vanilla` split "92%" across two lines in two of
  three runs) and 30% fewer source lines.
- `lumen7-next` is the server after two changes this round prompted: a text
  `lumen_get_components` result holds about 60,000 characters instead of 40,000, and names past 30
  come back in `deferred` instead of failing the request. In `lumen7`, two of three agents asked for
  more than 30 names and got an input error, and all three got a deferred list that took another
  call. In `lumen7-next` every agent got its 26 to 29 contracts in one call, with nothing deferred,
  but cost and tokens stayed within `lumen7`'s range.
- Lumen 7 doesn't meet the [acceptance bar](../../../docs/ai-efficiency.md#lumen-7-acceptance-bar)
  yet. It meets the checks and axe parts, but its median tokens are about four times `vanilla`'s,
  its MCP results exceed 50,000 characters, and its median visual polish is 7 of 10.

What the reviews and records found in Lumen itself, rather than in one agent's choices:

- An `Alert` with a `<strong>` title and a `<p>`, the form `packages/react/AGENTS.md` recommends,
  keeps the paragraph's bottom margin, so the banner has more space below its text than above.
- `Icon` imported from the root of `@santi020k/lumen-react`, rather than from
  `@santi020k/lumen-react/icons`, makes Vite emit every icon as a lazy chunk: 2,199 files and about
  600 KB gzipped in `dist`, though the entry chunk the page loads stays at 96 KB.

Two checks were fixed during the round, then applied to every arm before scoring. Battery sorting
matched "Battery: high to low" as ascending because the label holds "low"; the check now tries each
option and decides from the row order. Density clicked the radio inside a segmented control, which
sits under its visible label; the check now clicks the label when the radio can't be clicked.

## How the harness was checked

Before the first round, the verifier ran against three reference builds of Orbit written for that
purpose: a plain React and CSS build with native dialogs and selects, a variant with ARIA dialogs,
radio filters, a sort select, separate date and time inputs, button navigation and a switch theme
toggle, and a build on `@santi020k/lumen-react` 6.1.0 with its Select, DatePicker, TimeField,
Dialog, AlertDialog, Sheet, Drawer, DropdownMenu, Tabs, Switch, Progress and toasts. Each passed
all 24 checks. Builds with one behavior removed (Escape on the dialog, search, sorting, the drawer's
focus trap, focus return and the toast) failed only the matching checks. The session, metrics,
review and summary scripts ran end to end with a stand-in for the `claude` command, and the
anonymization was checked by searching the review folder for run, arm and library names.

## Limitations

- Agent runs vary. Three runs per arm is the minimum before reading a difference as real, and a
  difference smaller than the range across runs isn't one.
- One model, one effort level and one app. Results aren't comparable with the Fieldnote rounds,
  which used Claude Opus 5.5 at high effort and a different spec.
- The arms differ in more than the library version: `lumen6` uses published packages and its
  matching skills and MCP server, and `lumen7` uses unpublished tarballs, the checkout's skills and
  a local MCP build. `context-<arm>.md` records exactly what each session had.
- The prompt asks the Lumen agents to use the skill and MCP tools; it doesn't force them. The
  metrics show whether they did.
- The reviewer sees screenshots, not interaction, and one review is one judgment. Screenshots can
  hint at a library's look even though the reviewer is told to ignore it. A review per run scores
  that run's apps against each other, so its scores aren't calibrated against another run's.
- Token totals are not bills: most tokens are cache reads, and the cost is the CLI's estimate.
- Wall time comes from three sessions sharing one machine.
- The checks cover the requirements in the prompt. They don't replace human visual review or
  assistive-technology testing.

## Files

- [fixture/](fixture/) is the scaffold every arm starts from, with the seed data. Its `.gitignore`
  keeps `node_modules` and `dist` out of the prepared repositories.
- [requirements.txt](requirements.txt), [prompt.sh](prompt.sh) and [prompts/](prompts/) define the
  prompt; [arms/](arms/) sets up each arm.
- [prep.sh](prep.sh), [run-session.sh](run-session.sh), [context.mjs](context.mjs) and
  [run-round.sh](run-round.sh) prepare and run sessions.
- [verify.mjs](verify.mjs), [metrics.mjs](metrics.mjs) and [summarize.mjs](summarize.mjs) measure
  them.
- [judge/](judge/) holds the blind review.
