# AI build benchmark: Fieldnote

Can a coding agent build a multi-page app with fewer tokens when it uses Lumen instead of writing
every component itself? This folder records one pilot answer. Isolated Claude Code agents built the
same app from the same spec and scaffold, and only the UI approach differed. The results include
everything the agents produced, the harness that measured them, and the changes Lumen made because
of what the runs showed.

This is a pilot: one run per approach, one model, one task. It shows where tokens went. It doesn't
establish a general saving. Follow [marketing claim C-16](../../docs/marketing/STRATEGY.md) before
quoting any number from it.

## The task

Fieldnote is a three-page project tracker built with Vite 8, React 19 and strict TypeScript:

- An app shell with navigation, a light and dark theme toggle, and a focus-trapping mobile drawer.
- A dashboard with four stat tiles, per-project progress, recent activity and an over-budget banner.
- A projects table with search, a status filter, sorting, an empty state, a create and edit dialog
  with validation, row action menus, a delete confirmation and toasts.
- Settings tabs for profile, notifications and appearance, with theme and density choices.

The full prompt for each approach is in [prompts/](prompts/). Seed data, dependencies and build
configuration are fixed: agents may not edit `package.json`, `tsconfig.json`, `vite.config.ts`,
`index.html` or `src/data.ts`. Done means `pnpm run build` passes.

## Approaches

| Approach       | UI approach                                                     | Lumen guidance available                                                        |
| -------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| `vanilla`      | No UI library: every component and all CSS written by the agent | None                                                                            |
| `lumen-docs`   | `@santi020k/lumen-react` 6.0.0 for every component it provides  | The package README and type declarations in `node_modules`                      |
| `lumen-mcp`    | Same as `lumen-docs`                                            | The `lumen-ui` skill and the local Lumen MCP server                             |
| `lumen-mcp-v2` | Same as `lumen-docs`                                            | The skill and MCP server after the first fixes listed below                     |
| `lumen-mcp-v3` | Same as `lumen-docs`                                            | The skill and MCP server after closing the gaps v2 read source for              |
| `lumen-mcp-v4` | Same as `lumen-docs`                                            | The skill, MCP server and Lumen CLI with the batch call, type files and recipes |
| `lumen-mcp-v5` | Same as `lumen-docs`                                            | The skill as a router, an MCP server scoped to the project, and the Lumen CLI   |

## Controls

- Claude Code 2.1.326 in headless mode (`--print`), model `claude-opus-5-5`, effort `high`, a 40 USD
  budget cap, and the same tools: Read, Write, Edit, Glob, Grep and Bash limited to `pnpm run build`,
  `pnpm run typecheck` and `ls`. The skill and MCP approaches also get the Skill tool and the
  `lumen` MCP server.
- Every run starts in a fresh git-initialized copy of [harness/fixture](harness/fixture) with
  dependencies already installed. No session persistence, no user settings, memory or CLAUDE.md
  (`--setting-sources ""` and `--strict-mcp-config`). A probe run confirmed that the agent saw no
  prior context.
- Lumen packages are local 6.0.0 release candidates packed from the release branch. v1 runs used
  tarballs from `7b5727756`; v2 used tarballs and the MCP server from the change that adds this
  folder. v3 ran a day later with tarballs, the skill and the MCP server from release `6e92b4a59`,
  which also carries other release changes made since v2, such as the theme font on component roots.
  v4 ran the same day with tarballs, the skill and the MCP server from release `b74a45d14`, plus the
  `@santi020k/lumen` CLI as a devDependency. v5 ran the same day with tarballs, the skill and the
  MCP server from release `90e999f87`, and the CLI as in v4. All five are recorded in
  [results.json](results.json).
- v4 and v5 are the only approaches whose prompt differs from v3: they add one sentence saying the
  Lumen CLI is installed and may be run with `pnpm exec lumen`, and their Bash allowance adds that
  command.
- The skill approaches use `--setting-sources project` so the agent can load `.claude/skills`. That
  also exposes Claude Code's built-in skills and slash commands, which add a little listing
  context the other approaches don't have.

## Measurements

Token counts come from the final `result` event of each run's stream-JSON transcript, which totals
every model request. Peak context is the largest single request: uncached input, cache writes and
cache reads. Turns, tool calls and the files read come from the same transcript.

[harness/verify.mjs](harness/verify.mjs) then builds each app and checks it in Chrome at 1440 and
390 px wide:

- 18 behavior checks: navigation, theme toggle, dialog focus containment, Escape and focus return,
  validation, create with toast, search empty state, row menu, keyboard tabs, switches, and the
  mobile drawer.
- axe-core WCAG 2.0, 2.1 and 2.2 A and AA rules in light and dark themes, and horizontal overflow.
- Visual consistency: distinct text colors, backgrounds, font sizes, weights, radii, shadows and
  spacing values used across all three pages. Fewer distinct values means a more consistent UI.
- Source lines and gzip bundle sizes.

Focus containment counts focus on any page element outside an open dialog as an escape. A native
modal `<dialog>` lets Tab move into the browser's own UI after its last control; headless Chrome
reports that as the document body, so the check accepts it.

## Results

| Measure                            | vanilla   | lumen-docs | lumen-mcp | lumen-mcp-v2 | lumen-mcp-v3 | lumen-mcp-v4 | lumen-mcp-v5 |
| ---------------------------------- | --------- | ---------- | --------- | ------------ | ------------ | ------------ | ------------ |
| Total tokens                       | 1,724,304 | 20,850,058 | 7,954,285 | 7,183,863    | 7,729,211    | 6,299,787    | 3,323,087    |
| Cache reads                        | 1,536,179 | 20,504,304 | 7,674,151 | 6,960,856    | 7,480,612    | 6,114,414    | 3,132,554    |
| Uncached input and cache writes    | 99,136    | 261,919    | 219,836   | 165,681      | 187,262      | 134,080      | 141,382      |
| Output tokens                      | 88,989    | 83,835     | 60,298    | 57,326       | 61,337       | 51,293       | 49,151       |
| Agent turns                        | 49        | 154        | 89        | 94           | 101          | 87           | 57           |
| Model requests                     | 25        | 118        | 59        | 73           | 69           | 73           | 35           |
| Peak context per request           | 104,236   | 266,833    | 219,720   | 165,537      | 187,126      | 133,936      | 141,314      |
| Tool calls                         | 48        | 153        | 87        | 92           | 99           | 85           | 55           |
| Wall time (minutes)                | 12.8      | 14.2       | 9.0       | 8.5          | 8.9          | 8.3          | 7.4          |
| Behavior checks passed             | 18/18     | 18/18      | 18/18     | 18/18        | 18/18        | 18/18        | 18/18        |
| axe violations (nodes)             | 0         | 0          | 4         | 0            | 0            | 0            | 0            |
| Source lines (TS + CSS)            | 3,953     | 1,872      | 1,631     | 1,666        | 1,643        | 1,443        | 1,451        |
| Hand-written CSS lines             | 1,767     | 446        | 269       | 360          | 346          | 360          | 278          |
| JS gzip, as built                  | 80.3 KB   | 249.6 KB   | 251.5 KB  | 91.4 KB      | 94.3 KB      | 90.6 KB      | 93.2 KB      |
| JS gzip, rebuilt with the icon fix | —         | 90.8 KB    | 256.0 KB  | —            | —            | —            | —            |
| Distinct text colors               | 11        | 7          | 8         | 8            | 8            | 7            | 8            |
| Distinct backgrounds               | 24        | 9          | 10        | 12           | 12           | 10           | 11           |
| Distinct font sizes                | 14        | 9          | 8         | 11           | 10           | 8            | 8            |

All seven apps build. The four axe nodes in `lumen-mcp` are its dark-mode page heading and
description. That app never painted a page background, so axe measured its light text against the
default white canvas. On screen the canvas was dark only because the browser follows the root
`color-scheme`.

## What the runs showed

**Writing every component is cheap in tokens; reading about components is not.** The vanilla agent
wrote twice as much code but never read a file it didn't create. Its context stayed near 100K tokens
across 49 turns. The docs-only Lumen agent made 109 read, search and shell calls, against 9 for
vanilla. It read the whole 101 KB package README and the 73 KB component declarations, and both
stayed in context for every later turn. That is where its 20.9 million tokens went: 98 percent of
them were cache reads of that context.

**The skill and MCP server cut that to 8.0 million, still well above vanilla.** Usage contracts replaced
most declaration reading. The agent still read the README and `.d.ts` files to fill gaps the
contracts didn't cover: compound parts such as `DialogHeader`, per-component CSS imports, and
truncated import statements. The MCP results were large too: 31K characters of theme tokens for
every theme, 44K across six icon searches that returned snippets for every platform, 15K of rules
the server told it to read, and 10K of setup.

**Lumen produced less code and a more consistent UI.** Both Lumen apps used less than half the
source lines and at most a quarter of the CSS. They also used fewer distinct colors, backgrounds and font sizes
across pages. The vanilla app invented 24 background values.

**The runs found three Lumen bugs.**

1. `ThemeToggle`, `Calendar`, `Rating`, `Transfer`, `Cascader`, `DataTable` and other React
   components looked icons up by name, which bundled the whole 172 KB (gzip) icon catalog into any
   app that rendered them. They now import only their own icons. `scripts/check-bundle-size.mjs`
   guards a `ThemeToggle` consumer at 2.6 KB.
2. MCP icon search recommended `<Icon name="…">`, which loads the same catalog. The MCP-built app
   kept 256 KB of JS after the fix because of it. Icon search now takes a `framework` and returns the
   static import for React.
3. Nothing in the skill or MCP setup said that Lumen styles components but not the document. The
   React README, the skill references and MCP setup now give the page base.

## Changes made for v2

- `lumen-ui` skill: trust compatible usage contracts instead of re-reading declarations; call
  setup once with every planned component; request contracts together; pass `framework` to icon
  search; skip `lumen_get_rules` unless the docs index is needed; paint the page once.
- MCP server: compact theme summaries by default, icon results for one framework with React's
  static import, complete multi-line imports in setup, React and Elements usage contracts with the
  component stylesheet and related parts such as `DialogHeader` but without Astro-only attributes,
  the page base in setup, and server instructions that no longer require reading the rules when a
  skill is loaded. Details are in the `@santi020k/lumen-mcp` changelog.
- React adapter: static icon imports inside components (bug 1).

**v2 halved what the MCP server sent, but total tokens moved little.** MCP results went
from about 154K characters to 73K, and peak context fell from 220K to 166K tokens. The app had no axe
violations, painted its own page, and used static icons, so its JavaScript was 91 KB instead of
251 KB. Total tokens moved from 7.95 to 7.18 million. With one run each, that difference is within
normal run-to-run variation. The agent still made 58 read, search and shell calls (115K characters),
most of them into the package, to confirm compound-part props, the Dialog's focus behavior and CSS details the
contracts don't state. Those gaps are the next thing to close.

## Changes made for v3

The v2 transcript showed what the agent still read source for. Release `6e92b4a59` added those
facts to the MCP server; the `@santi020k/lumen-mcp` changelog has the details:

- `lumen_list_components` groups names and one-line descriptions by category: 25K characters for
  the React catalog. v2 got 64K, which Claude Code saved to a file and previewed.
- React usage contracts list each compound part with its props, such as `DropdownMenuItem`.
- Setup explains appearance: light by default, dark mode through `data-theme="dark"`, theme toggle
  wiring, presets and density.
- `Dialog`, `AlertDialog`, `Drawer` and `Sheet` state their keyboard and focus behavior.
- The validator accepts compound parts and the native `<table>` inside `Table`, and icon search
  ranks an exact match for each name in a list first.

**v3 read less of the package, but total tokens didn't fall.** Read, search and shell calls fell
from 59 to 43, and their results from 115K characters to 68K. The agent made 44 MCP calls instead
of 21, though, and they returned 164K characters instead of 73K. It made 31 `lumen_get_component`
calls one at a time, six of them at source detail. Total tokens were 7.73 million against 7.18 million,
and peak context was 187K against 166K. With one run each, neither difference is outside normal
run-to-run variation. The app passed all 18 checks with no axe violations.

The agent still went into the package for these, in order:

- The options `useThemeToggle` takes, and how `Select` gets its accessible name.
- Which icon export names exist, after icon search had already returned them.
- Density spacing values in the component CSS.
- Whether a dialog returns focus to its trigger when a menu item opens it.
- That `DialogForm` is the form wrapper the dialog layout expects.
- Keyboard behavior of `Segmented`.
- Whether a dropdown panel escapes a scrolling table, and its placement options.

The next steps are a batch call that returns many contracts in one result, and contracts that
state those facts.

## Changes made for v4

Release `b74a45d14` added three things for agents. The `@santi020k/lumen-mcp`, `@santi020k/lumen-react`
and `@santi020k/lumen` changelogs have the details:

- `lumen_get_components` returns up to 30 usage contracts in one call, with one merged import block,
  the stylesheets in order, and recipes that already compose several of the components.
- The React build writes a declaration file of about 1 KB per component, such as
  `dist/types/dialog.d.ts`, and React contracts name it as `typesFile`.
- `lumen add` installs several recipes in one run and prints the imports and setup they need;
  `lumen list recipes` lists them. The skill tells agents to use all three.
- The Select, Combobox and Dialog guidance says which panels open in the top layer and which stay
  inside a scrolling ancestor.

**v4 used the fewest tokens of the skill and MCP runs, still far above vanilla.** Total tokens were
6.30 million against 7.73 million for v3, and peak context was 134K against 187K. With one run each,
that is a direction to confirm, not a measured saving. The agent made 9 MCP calls that put 32K
characters into context, against 44 calls and 164K for v3. Its first batch call asked for 22 contracts. That
70,200-character result was over Claude Code's limit for one tool result, so the client saved it to a
file, and the agent queried it with `jq` five times. The app passed all 18 checks with no axe
violations, and its 1,443 source lines are the fewest of any run.

Package reads went the other way: 59 read, search and shell calls returning 95K characters, against
43 and 68K. About 36K of that was the new type files, read in a few batched `cat` commands instead
of the README or the bundles. It ran `lumen --help` and `lumen doctor` but installed
no recipe.

The agent still went into the package for these, in order:

- Dialog focus and lifecycle code in the compiled JavaScript, after the batch and a single Dialog
  contract.
- Where `Select`, `DropdownMenuItem` and `ThemeToggle` are defined, and the markup they render.
- `LumenThemeToggleOptions` and `LumenStatTone`. The type files import them from
  `@santi020k/lumen-core` instead of including them, and the agent couldn't find that package.
- Table `records` layout and density selectors in the component CSS.
- `AppHeader` part classes in its stylesheet.

After v4, `lumen_get_components` returns only what the selected framework needs. Entries leave out
catalog fields and the imports and styles the result already merges. A hook such as `useDialog`, and
attribute rows that several components repeat, are listed once, and a prop's reference row folds
into the prop. A result stops at about 40,000 characters and names the rest in `deferred`. The same
22 React names now return 16 contracts in 41,868 characters and 6 deferred names, which a second call
returns in 8,017. No agent has run against this change yet.

The next steps are type files that include the core types they use, and at least three runs per
approach before comparing totals.

## Changes made for v5

Release `90e999f87` loads only what the project needs and fixes what v4 looked up in the package.
The `@santi020k/lumen-mcp` and `@santi020k/lumen-react` changelogs have the details:

- The local MCP server reads the project's manifests and registers only the tools that project uses.
  Here it registered 11 of its 18 tools, so the tool definitions sent with every request fell from
  13,127 to 9,791 characters. `--target` or `LUMEN_MCP_TARGET` overrides the detection, and `all`
  keeps every tool.
- The `lumen-ui` skill is a router: a table sends each project kind to one reference file. The text
  loaded with the skill fell from 11,425 to 5,239 characters.
- `lumen_get_components` returns only what the selected framework needs and stops at about 40,000
  characters, as described in the v4 section.
- React type files include the `@santi020k/lumen-core` types they use.
- React examples pass header and footer content as props instead of Astro `slot` attributes.
  `ThemeToggle` shows `useThemeToggle` and its option defaults, `Select` shows a labelled field, and
  the `Table` guidance gives the stacked records markup.

The prompt is the same as v4's.

**v5 used 3.32 million tokens, against 6.30 million for v4 and 1.72 million for vanilla.** It made
35 model requests, against 73 for v4 and 25 for vanilla. Requests got fewer, not smaller: they
averaged about 95K tokens, against 86K for v4 and 69K for vanilla, and peak context was 141K against
134K and 104K. With one run each, that is a direction to confirm, not a measured saving.

The agent made 18 tool calls before its first write, against 49 for v4. It made 19 read, search and
shell calls returning 50K characters, against 59 and 95K. Its 12 MCP calls returned 120K characters,
against 9 and 32K: both batch calls, 42K and 24K characters, came back whole, where v4's oversized
batch went to a file the agent queried with `jq`. The app passed all 18 checks with no axe
violations, in 1,451 source lines.

The agent still went into the package, or back to the server, for these:

- Type files for components it already had contracts for, such as `Dialog`, `Tabs` and
  `ThemeToggle`, and for their parts: 27K characters across four `cat` commands.
- Icon export names. It searched for 11 names, and the search listed only the first 8. Icon search
  now lists up to 40 names and skips fuzzy matches when every name in the list resolves
  (`cf767d5db`, after this run).
- `lumen_get_setup`, called without a component list as the skill says, offered the full stylesheet
  as an alternative to per-component imports. The agent took it, and the first build had 506 kB of
  CSS (80 kB gzip). It noticed, listed `styles/components`, and switched to per-component imports:
  192 kB (24 kB gzip). `lumen doctor` reported a healthy integration both times.
- `lumen_list_components` returned the whole React catalog, 25K characters, before the agent chose
  names for the batch call.
- The `RadioCard` props, from its type file.
- `Dialog` at source detail, 7.9K characters, to confirm that a controlled `Dialog` mounted open
  calls `showModal`.

After v5, `lumen_get_setup` without components says that `lumen_get_components` lists the
stylesheets to import and keeps the full stylesheet for prototypes. `lumen_list_components` lists
names only unless a query, a recipe or `detail: "descriptions"` asks for descriptions: 3,282
characters for the React catalog instead of 24,953. No agent has run against these changes yet.

The next step is at least three runs per approach before comparing totals.

## Limitations

- One run per approach. Agent runs vary; repeat each approach at least three times before treating
  a difference as real. [docs/ai-efficiency.md](../../docs/ai-efficiency.md) has the stricter
  protocol for that.
- One model, one effort level, one client and one app. Other models read and plan differently.
- Token totals are not bills. Most tokens are cache reads, which providers price far below other
  input, and subscriptions don't bill per token. The CLI's cost estimates are in
  [results.json](results.json) for reference only.
- Wall time was measured on a shared development machine.
- The skill and MCP approaches ran against local, unpublished packages and server builds.
- The checks cover the requirements in the prompt. They don't replace human visual review or
  assistive-technology testing.

## Reproduce

You need Claude Code with an authenticated account, Node 22, pnpm and Chrome. Runs use account
usage.

1. Copy [harness/fixture](harness/fixture) to `$BENCH_DIR/<approach>` for each approach and run
   `pnpm install`. For the Lumen approaches, add `@santi020k/lumen-react` to the copy's
   dependencies first.
2. For the MCP approaches, copy the repository's `skills/` folder to `<approach>/.claude/skills`,
   build `packages/mcp`, and save
   [harness/mcp-lumen.example.json](harness/mcp-lumen.example.json) as `$BENCH_DIR/mcp-lumen.json`
   (and `mcp-lumen-v2.json` through `mcp-lumen-v5.json` for those rounds) with the server path filled in.
3. `git init` and commit each copy, so protected-file changes are detectable.
4. Run each approach: `BENCH_DIR=… harness/run-arm.sh <approach>`.
5. Measure: `BENCH_DIR=… node harness/metrics.mjs <approach>`, then
   `node harness/verify.mjs $BENCH_DIR/<approach> $BENCH_DIR/verify-<approach>`, then
   `BENCH_DIR=… node harness/summarize.mjs vanilla lumen lumen-mcp lumen-mcp-v2 lumen-mcp-v3 lumen-mcp-v4 lumen-mcp-v5`.
   `harness/result-sizes.mjs <transcript>` lists the largest tool results in a run.

## Files

- [apps/](apps/) holds each agent's final source, unedited, except that the Lumen apps' tarball
  dependency is replaced by `^6.0.0`. The repository's lint and spelling checks skip it.
- [prompts/](prompts/) holds the exact prompts.
- [results.json](results.json) holds per-run usage, checks, sizes, consistency counts and
  provenance.
- [harness/](harness/) holds the fixture, runner, metrics, verifier and summary scripts.

Raw transcripts stay local: they contain machine paths and session metadata.
