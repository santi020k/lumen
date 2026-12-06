# AI build benchmark: Fieldnote

Can a coding agent build a multi-page app with fewer tokens when it uses Lumen instead of writing
every component itself? This folder records one pilot answer. Isolated Claude Code agents built the
same app from the same spec and scaffold, and only the UI approach differed. The results include
everything the agents produced, the harness that measured them, and the changes Lumen made because
of what the runs showed.

A [comparison round](#comparison-round-other-ui-libraries-and-their-agent-tooling) adds four other
React UI libraries with their own agent tooling, a session that adds a page to the finished app, and
a session that builds a second app that has to match it.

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

## Comparison round: other UI libraries and their agent tooling

The rounds above compare Lumen with writing everything by hand. This round adds four other React UI
libraries, each with the agent tooling it publishes, and two more sessions per approach that test
what a larger project asks of a UI system: adding a page to an existing app, and building a second
app that has to match the first. It ran on 5 December 2026 with Claude Code 2.1.326 and Claude
Opus 5.5 at high effort, one run per session, 36 sessions in all.

### Sessions

Each approach ran three isolated sessions, each in its own folder with its own Claude Code process:

1. **Fieldnote**: the original prompt, unchanged, in a fresh copy of the fixture. 18 checks.
2. **Team page**: a new session adds a Team page to a copy of the Fieldnote its own approach built:
   a members table with search and a role filter, an invite dialog, and a row menu with change-access
   and remove dialogs. The prompt says to reuse the app's existing components, styles, spacing and
   patterns. The 18 Fieldnote checks plus 5 for the Team page.
3. **Ledger**: a new session builds a second app, an invoices list with summary tiles, a filtered
   table and a create dialog, that must "look like part of the same product family as Fieldnote". It
   can read its approach's Fieldnote source but not change it. 7 checks, on a copy of the fixture
   with invoice seed data ([harness/fixture-ledger](harness/fixture-ledger)).

The exact prompts are in [prompts/compare/](prompts/compare/).

### Approaches compared

| Approach       | UI                                                                              | Agent tooling                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| `vanilla`      | None                                                                            | None                                                                                                                                     |
| `shadcn-plain` | shadcn/ui 4.24.1 with Base UI and Tailwind CSS 4.3.5, set up with `shadcn init` | None; the shadcn CLI is allowed                                                                                                          |
| `lumen`        | `@santi020k/lumen-react` 6.0.0, packed at `7aa05b049`                           | The `lumen-ui` skill, the Lumen MCP server (11 tools for this project) and the Lumen CLI                                                 |
| `shadcn`       | Same as `shadcn-plain`                                                          | The shadcn skills (`shadcn-ui/ui` at `28ec0d7`), the shadcn MCP server (7 tools) and the shadcn CLI                                      |
| `mui`          | `@mui/material` and `@mui/icons-material` 9.6.0 with Emotion                    | The four skills of the MUI Claude Code plugin (`mui/material-ui` at `eb5ec30`) and `@mui/mcp` 0.1.11 (2 tools, 3 once its catalog loads) |
| `antd`         | `antd` 6.7.2                                                                    | What `antd setup --client claude` from `@ant-design/cli` 6.7.2 writes: a skill, a `CLAUDE.md` and its MCP server (8 tools); the antd CLI |
| `mantine`      | `@mantine/core`, `@mantine/hooks` and `@mantine/notifications` 9.9.0            | The nine skills of `mantinedev/skills` at `cc099a7` and `@mantine/mcp-server` 9.9.0 (5 tools)                                            |

Each library prompt says to use the library for every element it provides and to use its skills and
MCP tools for guidance; how much to look up is left to the agent. A model can write a widely used
library from memory, so a run can skip the library's tooling entirely. To compare the tooling
itself, each library also ran a `-tools` variant whose prompt adds one sentence, the same for every
library: load the skill before starting, get the documentation for every component from the MCP
tools or skill before writing code with it, even if the library is already known, and don't write
its APIs from memory. `shadcn-plain` is the opposite control: the same shadcn/ui project with no
skill and no MCP server.

### Comparison results

| Arm             | Fieldnote      | Team page     | Ledger        | Total           | Peak context       |
| --------------- | -------------- | ------------- | ------------- | --------------- | ------------------ |
| `vanilla`       | 2.03M, 25 req  | 1.23M, 19 req | 0.79M, 14 req | 4.05M, 58 req   | 116K / 93K / 91K   |
| `shadcn-plain`  | 1.92M, 30 req  | 1.05M, 22 req | 1.12M, 24 req | 4.09M, 76 req   | 104K / 70K / 72K   |
| `lumen`         | 3.65M, 38 req  | 1.13M, 19 req | 1.21M, 21 req | 5.99M, 78 req   | 139K / 74K / 84K   |
| `shadcn`        | 2.92M, 34 req  | 1.34M, 21 req | 2.29M, 35 req | 6.55M, 90 req   | 121K / 86K / 91K   |
| `mui`           | 2.75M, 35 req  | 1.29M, 18 req | 1.07M, 18 req | 5.11M, 71 req   | 118K / 93K / 89K   |
| `antd`          | 5.14M, 58 req  | 0.96M, 20 req | 0.98M, 17 req | 7.08M, 95 req   | 147K / 63K / 83K   |
| `mantine`       | 6.04M, 57 req  | 1.03M, 19 req | 1.95M, 26 req | 9.03M, 102 req  | 165K / 74K / 100K  |
| `lumen-tools`   | 2.63M, 28 req  | 1.01M, 15 req | 1.04M, 16 req | 4.68M, 59 req   | 135K / 95K / 96K   |
| `shadcn-tools`  | 4.57M, 45 req  | 2.41M, 30 req | 2.51M, 32 req | 9.48M, 107 req  | 155K / 115K / 117K |
| `mui-tools`     | 8.58M, 41 req  | 2.24M, 27 req | 3.21M, 29 req | 14.02M, 97 req  | 289K / 117K / 169K |
| `antd-tools`    | 7.45M, 59 req  | 1.10M, 16 req | 1.20M, 17 req | 9.74M, 92 req   | 175K / 88K / 103K  |
| `mantine-tools` | 15.53M, 66 req | 2.93M, 27 req | 4.00M, 31 req | 22.46M, 124 req | 334K / 151K / 196K |

Token totals include cache reads; peak context is per session (Fieldnote / Team page / Ledger).

| Arm             | MCP calls    | MCP result characters | Skills loaded | Library CLI calls | Package file reads |
| --------------- | ------------ | --------------------- | ------------- | ----------------- | ------------------ |
| `vanilla`       | - / - / -    | - / - / -             | 0 / 0 / 0     | 0 / 0 / 0         | 1 / 0 / 2          |
| `shadcn-plain`  | - / - / -    | - / - / -             | 0 / 0 / 0     | 2 / 0 / 2         | 7 / 2 / 5          |
| `lumen`         | 14 / 6 / 5   | 99K / 9K / 19K        | 1 / 1 / 1     | 4 / 0 / 0         | 9 / 1 / 5          |
| `shadcn`        | 0 / 0 / 0    | 0K / 0K / 0K          | 1 / 1 / 1     | 1 / 0 / 2         | 3 / 1 / 5          |
| `mui`           | 3 / 2 / 2    | 40K / 36K / 32K       | 1 / 0 / 1     | 0 / 0 / 0         | 7 / 0 / 3          |
| `antd`          | 5 / 2 / 6    | 22K / 11K / 38K       | 1 / 1 / 0     | 5 / 2 / 1         | 29 / 2 / 1         |
| `mantine`       | 1 / 0 / 0    | 0K / 0K / 0K          | 1 / 1 / 1     | 0 / 0 / 0         | 23 / 2 / 7         |
| `lumen-tools`   | 16 / 8 / 8   | 116K / 57K / 64K      | 1 / 1 / 1     | 1 / 0 / 1         | 8 / 2 / 3          |
| `shadcn-tools`  | 26 / 8 / 5   | 59K / 10K / 5K        | 1 / 1 / 1     | 2 / 4 / 2         | 4 / 0 / 1          |
| `mui-tools`     | 20 / 5 / 7   | 646K / 101K / 149K    | 2 / 2 / 2     | 0 / 0 / 0         | 13 / 5 / 6         |
| `antd-tools`    | 44 / 19 / 22 | 191K / 90K / 108K     | 1 / 1 / 1     | 6 / 2 / 4         | 20 / 1 / 4         |
| `mantine-tools` | 73 / 28 / 28 | 394K / 138K / 180K    | 2 / 2 / 3     | 0 / 0 / 0         | 16 / 1 / 4         |

Skills loaded counts `Skill` tool calls. Library CLI calls are shell commands that run `lumen`,
`shadcn` or `antd`. Package file reads are read, search and shell calls whose input names
`node_modules`.

| Arm             | Checks              | axe nodes  | Team-only style values | Ledger categories below 1.00                                           | Source lines (+ CLI-copied)               |
| --------------- | ------------------- | ---------- | ---------------------- | ---------------------------------------------------------------------- | ----------------------------------------- |
| `vanilla`       | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | none                                                                   | 3724 / 4438 / 1889                        |
| `shadcn-plain`  | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | colors 0.86, backgrounds 0.88, fontSizes 0.80                          | 1735 (+1981) / 2409 (+1981) / 894 (+1044) |
| `lumen`         | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 1                      | colors 0.70, backgrounds 0.86, spacing 0.94, buttons 0.33, fields 0.00 | 1691 / 2281 / 761                         |
| `shadcn`        | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 2                      | fontSizes 0.80                                                         | 1581 (+2413) / 2228 (+2413) / 835 (+1370) |
| `mui`           | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | backgrounds 0.67                                                       | 1992 / 2720 / 934                         |
| `antd`          | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | backgrounds 0.86                                                       | 1800 / 2292 / 1046                        |
| `mantine`       | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | spacing 0.90                                                           | 1632 / 2248 / 771                         |
| `lumen-tools`   | 18/18 / 23/23 / 7/7 | 8 / 10 / 0 | 0                      | colors 0.80, backgrounds 0.86, buttons 0.33, fields 0.00               | 1598 / 2211 / 756                         |
| `shadcn-tools`  | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 2                      | none                                                                   | 1589 (+2380) / 2213 (+2380) / 809 (+1370) |
| `mui-tools`     | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 1                      | none                                                                   | 1900 / 2625 / 941                         |
| `antd-tools`    | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | backgrounds 0.88, spacing 0.90                                         | 1346 / 1815 / 685                         |
| `mantine-tools` | 18/18 / 23/23 / 7/7 | 0 / 0 / 0  | 0                      | none                                                                   | 1770 / 2505 / 804                         |

Team-only style values counts the computed colors, backgrounds, font sizes and weights, radii,
shadows, spacing, and button and field sizes that appear on the Team page and on no other page.
For each of those categories, the Ledger column lists the ones where some of Ledger's values don't
appear in Fieldnote, with the share that does. Source lines count TypeScript and CSS in `src`
without the seed data; for shadcn/ui, the component source its CLI copied into `src/components/ui`
is shown separately.

### Blind screenshot review

A separate agent scored 14 screenshots of each approach's apps from lettered folders, without being
told which approach built them. It gave 1 to 5 for how closely the Team page matches the other
pages, how closely Ledger matches Fieldnote, and overall polish. A first review was discarded: its
page screenshots were taken right after interactions and showed passing states, such as a theme
transition halfway through, a focused skip link and a hover tooltip. The verifier now settles each
page before its screenshot. Both reviews' scores and the reviewer's notes are in
[compare-results.json](compare-results.json).

| Approach        | Team page matches | Ledger matches Fieldnote | Polish |
| --------------- | ----------------- | ------------------------ | ------ |
| `vanilla`       | 5                 | 5                        | 3      |
| `shadcn-plain`  | 4                 | 5                        | 4      |
| `lumen`         | 4                 | 4                        | 2      |
| `shadcn`        | 5                 | 5                        | 4      |
| `mui`           | 5                 | 5                        | 4      |
| `antd`          | 5                 | 5                        | 4      |
| `mantine`       | 5                 | 4                        | 4      |
| `lumen-tools`   | 4                 | 4                        | 3      |
| `shadcn-tools`  | 5                 | 5                        | 3      |
| `mui-tools`     | 5                 | 5                        | 5      |
| `antd-tools`    | 5                 | 5                        | 3      |
| `mantine-tools` | 5                 | 4                        | 4      |

The two Lumen approaches had the lowest polish scores in both reviews, for their 390-pixel layouts.
Both agents used the `records` layout of Lumen's `Table` for narrow screens. It places each cell in
a grid track at least 9rem wide and sets `overflow-wrap: anywhere`, so email addresses break
mid-word, progress percentages wrap, and the actions cell gets a labelled row of its own. Those
come from Lumen's styles, not from the agents' code. The reviewer also noted that the Lumen
Ledgers add colored summary values and a badge variant Fieldnote doesn't use, and that the
`lumen-tools` Ledger has smaller controls, which is the density difference above.

### Findings

- **Every session met the spec.** With the final verifier, all 36 apps pass all of their checks. The
  only axe findings are in the `lumen-tools` Fieldnote and its Team page: the agent gave its brand
  link an `aria-label` that doesn't contain its visible text, and axe reports it once per page.
- **The Team page stayed consistent in every approach.** Each session added at most two style
  values that no other page uses, and each was a component that first appears on the Team page: an
  avatar background in `lumen`, a secondary button in `shadcn` and `shadcn-tools`, one font size in
  `mui-tools`. At this size, a fresh session told to reuse the app's code did so with or without a
  library.
- **Ledger matched Fieldnote where the shared styling lived in files the session read.** In
  `vanilla`, 457 of the 535 distinct lines in Ledger's stylesheet also appear in Fieldnote's, and
  every style value Ledger renders also appears in Fieldnote. In the library approaches, the
  library's defaults carried most of the match. `lumen` and `lumen-tools` share the fewest button
  and field values: both Fieldnote builds set `data-ui-density="comfortable"` on the document root
  from the Settings state at runtime, which gives 44-pixel controls, and both Ledger sessions left Lumen's default density, which gives
  40-pixel controls. The density lived in application state, not in a stylesheet or theme file the
  Ledger session would copy.
- **Without the extra sentence, the agents used little of the libraries' tooling.** Across their
  three sessions the `shadcn` agent made no MCP calls (it loaded the shadcn skill and used the CLI),
  `mantine` made 1, `mui` 7, `antd` 13 and `lumen` 25. The `mantine` and `antd` builds read
  installed package files 23 and 29 times.
- **With the sentence, cost followed how much the lookups returned.** In the Fieldnote sessions,
  `shadcn-tools` made 26 MCP calls that returned 59K characters, `lumen-tools` 16 calls and 116K,
  `antd-tools` 44 calls and 191K, `mantine-tools` 73 calls and 394K, and `mui-tools` 20 calls and
  646K. Every later request carries what earlier lookups returned, so peak context reached 289K
  tokens in `mui-tools` and 334K in `mantine-tools`.
- **Each follow-up session cost less than its approach's build.** Every Team page and Ledger
  session used fewer tokens than the Fieldnote session of its approach: 0.79M to 2.29M without the
  extra sentence, and 1.01M to 4.00M with it.
- **Libraries reduced the code the agent wrote.** `vanilla` wrote 3,724 lines for Fieldnote, and
  the library approaches wrote 1,346 to 1,992 lines of their own. The shadcn CLI copied another
  1,981 to 2,413 lines of component source into each Fieldnote.

### Limitations of this round

- One run per session. The differences in the tables are single observations, not measured
  differences between libraries; repeat each session at least three times before comparing them.
- One model at one effort level. A model's training data decides how much of each library it can
  write without looking anything up, so other models will distribute differently.
- The app is small. Three pages, a fourth page and a second small app don't reproduce the size, age
  or number of contributors of a large product.
- In the first attempts, the MUI MCP server failed to connect in all six sessions, and the Mantine
  server in four. Starting them with `npx` under parallel runs took longer than Claude Code's
  connection window, and the MUI server waits for a hosted documentation catalog that took 30 to 60
  seconds to answer when idle. Those sessions were run again with locally installed servers,
  `MCP_TIMEOUT=60000` and a catalog request before each MUI session; every session in the tables
  reported its MCP server connected. The failed runs aren't in the tables.
- The verifier was extended during the round to drive each library's widgets the way a user does:
  popups rendered outside the page flow, Base UI focus guards and toasts, antd navigation menus,
  manual tab activation, segmented date fields, placeholder options, required owner fields, and a
  remove action disabled for the signed-in user. Each change was checked against deliberately broken
  copies that must still fail. Every app was scored again with the final verifier.
- The antd, Mantine and shadcn/ui setups follow each project's published instructions as of the run
  date, but not every detail matches what a team would choose. `antd setup` also writes a
  `CLAUDE.md`. The shadcn CLI adds a component's npm dependencies when it adds the component:
  `shadcn-plain` added `sonner` and `next-themes` to `package.json` that way.
- A blind screenshot review by one model instance is a judgment, not a measurement.

### Follow-ups for Lumen

- The `records` layout of `Table` should keep words whole and give the actions cell a place
  without its own labelled row.
- A density an app sets at runtime doesn't reach a second app built from its source. Lumen's setup
  guidance should treat density as a project setting kept in a file, like the theme, so a later
  session finds it.
- The `lumen-tools` agent passed initials to `Avatar` as children instead of `fallback`, and the
  initials render off center. Check whether `Avatar` should accept text children or say what it
  expects.

## Replicate round: three runs of the tools-required approaches

The comparison round ran each session once. This round repeats the five `-tools` approaches three
times each, after Lumen took up that round's follow-ups. It ran on 5 December 2026 with Claude Code
2.1.326 and Claude Sonnet 5.5 at medium effort, a cheaper setting than the comparison round's, so
its numbers don't compare with the tables above. Each run is the same three sessions with the same
`-tools` prompts from [prompts/compare/](prompts/compare/); 45 sessions in all. The five approaches
of a run ran side by side.

The library setups and vendored skills are the comparison round's. The Lumen packages and MCP
server were built from `f80e8d3e9`, which includes the `records` layout fix for `Table`, density
guidance in the skill, `Avatar` naming its picture, React contracts with every part's props and
referenced types, the validator's label-content rule, and `lumen_get_project`, which hands a later
session the existing app's setup.

### Replicate results

| Median (lowest–highest)      | lumen-tools         | shadcn-tools        | mui-tools           | antd-tools          | mantine-tools       |
| ---------------------------- | ------------------- | ------------------- | ------------------- | ------------------- | ------------------- |
| Total tokens                 | 2.27M (1.96M–2.53M) | 2.35M (2.33M–3.30M) | 3.03M (2.87M–3.65M) | 3.89M (2.22M–4.41M) | 3.60M (3.19M–4.40M) |
| Fieldnote tokens             | 1.01M (0.78M–1.33M) | 1.31M (0.93M–1.75M) | 1.59M (1.46M–2.33M) | 3.12M (1.42M–3.33M) | 1.56M (1.51M–2.10M) |
| Team page tokens             | 0.51M (0.41M–0.66M) | 0.47M (0.36M–0.56M) | 0.72M (0.50M–0.81M) | 0.44M (0.44M–0.47M) | 1.05M (0.83M–1.10M) |
| Ledger tokens                | 0.75M (0.52M–0.79M) | 0.93M (0.68M–0.99M) | 0.76M (0.56M–0.83M) | 0.34M (0.34M–0.64M) | 0.68M (0.62M–1.74M) |
| Model requests               | 40 (36–43)          | 47 (45–57)          | 54 (49–55)          | 39 (32–46)          | 45 (40–48)          |
| Agent minutes                | 8.2 (8.0–8.8)       | 17.9 (15.5–18.6)    | 11.2 (9.0–12.8)     | 13.3 (8.3–13.4)     | 12.4 (11.7–12.8)    |
| CLI cost estimate            | $1.58 ($1.56–$1.62) | $1.67 ($1.65–$1.86) | $1.94 ($1.88–$2.27) | $2.09 ($1.81–$2.42) | $2.24 ($2.15–$2.61) |
| Peak context                 | 90K (87K–93K)       | 90K (88K–107K)      | 101K (91K–130K)     | 163K (113K–179K)    | 153K (137K–156K)    |
| MCP calls                    | 13 (12–15)          | 14 (14–17)          | 10 (9–11)           | 60 (59–73)          | 53 (51–66)          |
| MCP result characters        | 179K (163K–184K)    | 15K (8K–47K)        | 139K (82K–171K)     | 431K (360K–450K)    | 327K (247K–467K)    |
| Package file reads           | 4 (3–7)             | 2 (1–2)             | 6 (4–8)             | 11 (7–12)           | 8 (3–11)            |
| Checks passed (of 48)        | 48 (48–48)          | 48 (48–48)          | 48 (48–48)          | 48 (46–48)          | 48 (47–48)          |
| axe violation nodes          | 0 (0–0)             | 0 (0–1)             | 12 (0–12)           | 12 (0–12)           | 0 (0–0)             |
| Team-only style values       | 2 (2–2)             | 1 (0–2)             | 2 (0–2)             | 0 (0–1)             | 0 (0–1)             |
| Ledger categories below 1.00 | 0 (0–2)             | 0 (0–0)             | 0 (0–1)             | 0 (0–0)             | 0 (0–1)             |
| Source lines (no CLI copies) | 2671 (2598–2939)    | 3426 (3215–3526)    | 3668 (3414–3827)    | 2694 (2182–2871)    | 3051 (2703–3249)    |
| Fieldnote JS, gzip           | 90K (90K–254K)      | 168K (167K–168K)    | 177K (177K–187K)    | 351K (350K–389K)    | 177K (176K–183K)    |

Rows that name no session are a run's total across its three sessions; peak context is the largest
prompt in any of them. The CLI cost estimate is Claude Code's figure at API prices,
not a bill. Agent minutes are wall-clock time with five approaches running at once.

| Approach      | r1                   | r2                   | r3                   |
| ------------- | -------------------- | -------------------- | -------------------- |
| lumen-tools   | 1.96M, 48/48, axe 0  | 2.53M, 48/48, axe 0  | 2.27M, 48/48, axe 0  |
| shadcn-tools  | 2.35M, 48/48, axe 0  | 3.30M, 48/48, axe 1  | 2.33M, 48/48, axe 0  |
| mui-tools     | 2.87M, 48/48, axe 0  | 3.03M, 48/48, axe 12 | 3.65M, 48/48, axe 12 |
| antd-tools    | 2.22M, 48/48, axe 12 | 4.41M, 48/48, axe 12 | 3.89M, 46/48, axe 0  |
| mantine-tools | 3.19M, 47/48, axe 0  | 3.60M, 48/48, axe 0  | 4.40M, 48/48, axe 0  |

### Replicate findings

- **Checks and axe.** All three `lumen-tools` runs passed all 48 checks, axe found nothing, and no
  page overflowed. `shadcn-tools` passed every check; axe found one scrollable region without
  keyboard-focusable content in one Ledger. `mui-tools` passed every check; axe found text at
  1.73:1 contrast on its Team page in two runs, and in two runs its Projects and Team pages were
  wider than the viewport at 1440 and 390 pixels. `antd-tools` failed the create-project check in one run (the
  toast appeared and no row was added), and axe found low-contrast text in two runs: red on white at
  3.26:1 (r1) and avatar initials at 2.96:1 in dark mode (r2).
  `mantine-tools` didn't return focus to the button that opened a Ledger dialog in one run, and its
  Projects and Team pages were 229 pixels wider than a 390-pixel viewport in another.
- **Cost and tokens.** The highest `lumen-tools` cost estimate, $1.62, is lower than every other
  approach's lowest; the closest is $1.65 for `shadcn-tools`. The token ranges overlap: `lumen-tools` used
  1.96M to 2.53M tokens a run, `shadcn-tools` 2.33M to 3.30M and `antd-tools` 2.22M to 4.41M.
- **Where the approaches differ.** Fieldnote, built from an empty project, has the widest spread for
  most approaches.
  In the later sessions `shadcn-tools` and `antd-tools` had lower Team page medians than
  `lumen-tools`, and `antd-tools` and `mantine-tools` lower Ledger medians.
- **Lookup size.** `antd-tools` and `mantine-tools` made 53 to 60 MCP calls a run (medians) that
  returned 327K to 431K characters, and their peak context reached 153K to 163K tokens.
  `lumen-tools` made 13 calls that returned 179K characters with a 90K peak; `shadcn-tools` made 14
  that returned 15K.
- **Lumen's project tool.** Every `lumen-tools` Team page session called `lumen_get_project` and read
  no installed package files. No Ledger session called it; they read Fieldnote's source instead.
  In r3, Ledger's colors (0.67) and backgrounds (0.86) didn't all appear in Fieldnote. In all three
  runs the Team page added one background and one button style that no other page uses.
- **Bundle size.** In r3 the agent used `DatePicker`, and Fieldnote shipped 254K of gzipped
  JavaScript instead of about 90K: the React `DatePicker` pulled in the whole icon catalog. That was
  fixed after these runs, in `51ad98540`.

### Limitations of this round

- Three runs show the spread, not a statistical difference; the token ranges overlap.
- One model at one effort level, and the five `-tools` approaches only. The plain library
  approaches and `vanilla` weren't repeated.
- Lumen's tooling from before the comparison round's follow-ups wasn't run with this model, so the
  change since that round can't be credited to the follow-ups alone.
- The Lumen packages are unpublished builds from `f80e8d3e9`. The published 6.0.0 has later
  changes, including the `DatePicker` fix.
- In r2 the MUI MCP server failed to connect in the Team page and Ledger sessions. Both sessions ran
  again with the server connected; the failed attempts aren't in the tables.
- The sessions could read the machine's global Git configuration: the r3 `shadcn-tools` settings
  page in Fieldnote and Grow prefills the Git user name. The harness now hides that configuration
  from later runs.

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

To reproduce the comparison round:

1. Copy [harness/fixture](harness/fixture) to `$BENCH_DIR/base-fieldnote` and
   [harness/fixture-ledger](harness/fixture-ledger) to `$BENCH_DIR/base-ledger`, and run
   `pnpm install` in each.
2. Set `LUMEN_REPO` to a checkout with Playwright installed and `packages/mcp` built, pack the
   Lumen 6.0.0 tarballs into `$BENCH_DIR/tarballs`, and clone `shadcn-ui/ui`, `mui/material-ui` and
   `mantinedev/skills` into `$BENCH_VENDOR` as `shadcn-ui_ui`, `mui_material-ui` and
   `mantinedev_skills` at the commits listed in [compare-results.json](compare-results.json).
3. For each approach in [harness/compare-arms/](harness/compare-arms):
   `harness/prep-compare.sh <approach>`, then `harness/run-compare-arm.sh <approach>`. The second
   script runs the Fieldnote session, verifies it, copies it for the Team page session, and runs the
   Team page and Ledger sessions side by side. Check that the first line of each
   `agent-<approach>-<session>.jsonl` reports the MCP server as `connected`. Sessions use Claude
   Opus 5.5 at high effort; set `BENCH_MODEL` and `BENCH_EFFORT` to run a cheaper check, whose
   results aren't comparable with the tables above.
4. `node harness/summarize-compare.mjs <approaches…> > compare-results.json`, then
   `node harness/compare-tables.mjs compare-results.json` prints the tables above.

To reproduce the replicate round:

1. Prepare a folder per run, such as `$BENCH_ROOT/r1`, as in the comparison round's steps 1 and 2,
   with the Lumen tarballs and MCP server built from the commit in
   [replicate-results.json](replicate-results.json).
2. `BENCH_ROOT=… LUMEN_REPO=… BENCH_VENDOR=… harness/run-replicate.sh r1` prepares and runs the five
   `-tools` approaches of that run side by side with Claude Sonnet 5.5 at medium effort. Repeat for
   each run, and check that every session reports its MCP server as `connected`.
3. In each run folder: `BENCH_DIR=$BENCH_ROOT/r1 node harness/summarize-compare.mjs lumen-tools
   shadcn-tools mui-tools antd-tools mantine-tools > $BENCH_ROOT/r1/results.json`.
4. `node harness/export-replicates.mjs $BENCH_ROOT <provenance.json> r1 r2 r3` writes
   `replicate-results.json` and `apps/replicates/`, and
   `node harness/replicate-tables.mjs replicate-results.json` prints the tables above.
   `BENCH_ROOT=… node harness/replicate-screenshots.mjs r1 r2 r3` writes the screenshots, and
   `node harness/replicate-page-data.mjs <folder>` writes the datasets of a comparison page.

## Files

- [apps/](apps/) holds each agent's final source, unedited, except that the Lumen apps' tarball
  dependency is replaced by `^6.0.0`. The repository's lint and spelling checks skip it.
- [apps/compare/](apps/compare/) holds the comparison round's apps: each approach's Fieldnote,
  Fieldnote with the Team page, and Ledger, unedited apart from the same Lumen dependency change.
- [apps/replicates/](apps/replicates/) holds the replicate round's apps for each run, unedited apart
  from the same Lumen dependency change, each session's verification as
  `verify-<approach>-<session>.json`, and the first screen of five views of each run's apps in
  `screenshots/`.
- [prompts/](prompts/) holds the exact prompts; [prompts/compare/](prompts/compare/) holds the
  comparison round's, with the benchmark folder written as `<BENCH_DIR>`.
- [compare-results.json](compare-results.json) holds the comparison round's usage, tool use, checks,
  style values, screenshot review scores and provenance.
- [replicate-results.json](replicate-results.json) holds the replicate round's usage, tool use,
  checks, style values and provenance for each run.
- [results.json](results.json) holds per-run usage, checks, sizes, consistency counts and
  provenance.
- [harness/](harness/) holds the fixture, runner, metrics, verifier and summary scripts.

Raw transcripts stay local: they contain machine paths and session metadata.
