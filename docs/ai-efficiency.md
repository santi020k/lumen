# AI UI efficiency evaluation

Lumen is designed to reduce repetitive UI code and unnecessary AI context. This protocol tests that
goal instead of assuming that components, a shorter prompt, or MCP must save tokens. It is separate
from [agent contract-conformance evaluations](agent-benchmarks.md).

## Scope and controls

`scripts/evaluate-ai-efficiency.mjs` now compares four tasks: the original React profile dialog and
notification preferences, a larger React workspace settings screen with combined member filters,
and notification preferences using actual Lumen Elements inside the same React host. The Elements
trial measures that adapter integration; it is not an Astro, native, or framework-free application
benchmark. Each task has three approaches:

1. `scratch`: React, native HTML controls, and agent-written CSS.
2. `docs`: public Lumen React components, installed declarations, and the package README.
3. `skill-mcp`: the same target adapter and documentation plus the portable skill and local MCP catalog.

The product requirements, synthetic data, React runtime, viewport sizes, verification, and repair
allowance stay the same. Styles for the Lumen approaches come from the library; scratch supplies its
own styles. Dependency installation is performed by the host and excluded from generation. Agents
write only `Screen.tsx` and `Screen.css`; the host provides typed CSS imports and owns compilation.

Pin model and reasoning effort explicitly. The report records CLI version, Git revision, and hashes
of the harness, verifier, catalog, and skill. Each run starts in a fresh directory and CLI session.
Rotate the approach order across repetitions and tasks. The default is three repetitions per task
and approach: 36 runs. Each allows an initial attempt and at most one repair in a fresh session with
the failed output and verifier feedback. Both attempts count toward usage and time.

The Git revision identifies the checkout base. A local candidate can include uncommitted changes;
the recorded source hashes identify the measured files. Keep the saved harness with the evidence,
and distinguish this candidate from a published package or final release commit.

Existing authenticated CLI access is required. Invocations ignore user configuration and use the
workspace-write sandbox; credentials remain in the existing CLI store. Shared client/system context
can still contribute to usage. Fresh directories do not guarantee cold provider caches. Do not
describe these runs as a bare-model API benchmark or a universal cold-cache comparison.

## Run locally

Follow [contributor setup](../CONTRIBUTING.md), install Chromium for Playwright if absent, and build
the local React , Elements and MCP packages. This is opt-in work that consumes account usage; do not add live
agent invocations to ordinary CI.

```bash
pnpm install --frozen-lockfile
pnpm --filter @santi020k/lumen-react... run build
pnpm --filter @santi020k/lumen-elements... run build
pnpm --filter @santi020k/lumen-mcp run build
pnpm exec playwright install chromium
pnpm run test:ai-efficiency
pnpm run test:ai-efficiency:browser
pnpm run eval:ai-efficiency --model <model-id> --effort <reasoning-effort> \
  --repetitions 3 --output /absolute/path/outside-the-repository
```

Use a new evidence directory. The runner refuses an existing nonempty directory or a destination
inside the repository. It never commits, deploys, or uploads evidence. An invocation has a ten-minute
limit, followed by termination. A missing final usage event stays unavailable rather than becoming
zero. A report with failed cases produces a nonzero exit; keep those cases in the results.

```bash
pnpm run eval:ai-efficiency --verify-only --output /path/to/saved/evidence
```

This only rechecks saved implementations. It neither reruns generation nor changes the recorded
usage. If the harness was corrected, label previous runs diagnostic, preserve their evidence, and
start a complete new matrix. Never pool runs from different verifier versions as one comparison.

## Measurements

The runner reads completed-turn usage from `codex exec --json`:

- `inputTokens`: all reported input, including prompts, read files, tool context, and cached input.
- `cachedInputTokens`: a subset of input, reported separately and never added twice.
- `outputTokens`: reported output from every attempt.
- `totalTokens`: input plus output across initial and repair attempts.
- `toolCalls`: completed command, MCP, and file-change events; this is a client event count.
- `durationMs`: agent invocation plus local verification time, excluding fixture installation.
- `status`, `attempts`, and `diagnostic`: retain every outcome, including failed or unmeasured runs.

Per-task/approach summaries show medians, run counts, pass counts, and total workload tokens. Missing
usage invalidates the complete group token aggregate. It is not acceptable to drop failed runs,
use output tokens alone, or calculate a savings percentage from only the cheapest attempt.
Token totals are not billing: cached input, output, reasoning, subscriptions, and rates depend on
the provider. Consult its usage semantics before translating a result into cost.
Elapsed time on a shared development machine can include competing local work. Report that condition
and do not interpret those durations as an isolated speed benchmark.

The parser follows the [Codex non-interactive event format](https://learn.chatgpt.com/docs/non-interactive-mode)
and the principle of measuring usage alongside deterministic checks in
[OpenAI's skill evaluation guide](https://developers.openai.com/blog/eval-skills).

## Independent quality checks

The host, rather than the agent's final prose, determines success. It checks strict TypeScript,
forbidden explicit `any`, the assigned library approach, runtime errors, meaningful headings and
labels, responsive overflow, and axe WCAG 2.2 AA-related rules at 390px and 1440px. The dialog adds
initial focus, forward/reverse focus containment, Escape and button dismissal, focus restoration,
and edit preservation. Settings adds keyboard disclosure, preserved edits, and save feedback.
Screenshots are retained for visual inspection. Protected fixture files are hashed before and after
generation. The browser regression also verifies the actual public React guide example and its CSS
import, so a missing harness declaration cannot masquerade as an agent failure.

These checks do not establish comprehensive accessibility, visual design quality, performance, or
production readiness. Keep human visual and assistive-technology review separate. The published October 4 sample
is small and covers two React tasks, one client/model per run, and local candidate packages; it cannot
establish every framework, native adapter, competitor, or production workflow.

## Publication boundary

Publish sanitized per-run usage, all outcomes, summaries, prompts, exact model/client/revision,
source hashes, and limitations together. Raw authenticated client transcripts and stderr remain
local and must be inspected for sensitive information before sharing. Do not commit them.

```bash
pnpm run report:ai-efficiency --input /path/to/evidence/results.json \
  --output /path/to/new-public-results.json
```

The exporter requires a complete matrix with at least three repetitions, retains failed and
unmeasured outcomes, validates attempt accounting, and recomputes summaries. It removes local
diagnostics and excludes raw transcripts. The original evidence and an existing output file are
never overwritten. Inspect the exported prompts and provenance before sharing the file.

### Compare saved runs over time

```bash
pnpm run report:ai-efficiency --compare /path/to/older-evidence --compare /path/to/newer-evidence \
  --output /path/to/new-trend.md
```

Pass two or more saved reports, oldest first. Each input can be an evidence directory, a raw
`results.json` or a public export. The command compares consecutive reports for each task and
approach without rerunning or fetching anything. It reports passes, failed runs, failed attempts,
successful repairs, median duration, median total tokens, screenshot coverage and optional blind
visual scores. Only a passing retry counts as a repair.

For directory inputs the command counts runs with PNG files. An optional `visual-review.json`
can record scores from 0 to 10. Each score must identify one recorded run, as in this example.

```json
{ "runs": [{ "case": "profile-dialog", "mode": "docs", "repetition": 1, "score": 8 }] }
```

The report rejects duplicate scores and totals that omit a failed attempt. A metric gets a
delta only when every run in both groups measured it. Other rows show `missing` or `partial`.

Each comparison needs complete repetitions and matching schema, model, effort, CLI version,
repair allowance, harness, verifier, metrics, framework and prompt. Schema 2 also requires
matching scenario hashes. Missing provenance or a mismatch marks a group as not comparable.
A task or approach present on one side only is unmatched. Choose a new output path ending in
`.md` for Markdown or `.json` for JSON. Existing files are never overwritten.

The October 4 comparison also publishes a source archive alongside its JSON report. It preserves
the measured harness, verifier, token parser, stylesheet, and MCP catalog with their original hashes,
so later formatting or library changes do not erase that evidence. Raw client transcripts are excluded.

A measured result must identify the compared approach and task. If the skill/MCP approach costs
more context on a small task, state that result. Changes in source length are not token savings.
Follow [marketing claim C-15 and C-16](marketing/STRATEGY.md); the landing page does not promise a
percentage, a lower bill, or fewer corrections without evidence for that exact claim.

## Expanded evaluation provenance

New runs use report schema 2 and a four-task matrix. Scenario definitions are centralized in
`scripts/lib/ai-efficiency-scenarios.mjs` and hashed alongside the harness/verifier. Both adapter
distribution trees are hashed, including imported modules. The public exporter retains schema 1
support for the original two-task reports and rejects missing/duplicate runs in either matrix.
Do not pool the expanded protocol with the published October 4 experiment or overwrite its report
and source archive. No new token-saving result follows merely from adding these fixtures.

The workspace verifier checks case-insensitive search combined with role filtering, empty/recovery
states and retained preference edits. The Elements verifier requires real upgraded custom controls
for the field and both named actions; native-only substitutes fail. Browser regressions include
working implementations and deliberately broken combined filters or adapter substitutions.
The host registers Input and Button once for the Elements trial. Scratch still receives native
HTML/React instructions and no component package; the shared product requirements remain equal.

## Build ledger

The home page and `/guides/measure-ai-ui-token-usage#build-ledger` show the AI tokens and Git
changes behind Lumen. `apps/docs/src/data/ai-build-ledger.ts` holds the snapshot; update its numbers,
dates and revision together.

- Codex: the last cumulative `total_token_usage` in each `~/.codex/sessions` rollout whose
  `session_meta` cwd is the repository or one of its worktrees. Add back usage lost when a resumed
  session's counter restarts, and subtract the parent total a forked thread starts with. Subagent and
  automatic review sessions are separate rollouts and count once each.
- Claude Code: assistant `message.usage` in `~/.claude/projects/*santi020k-lumen*/**/*.jsonl`,
  including subagent transcripts, deduplicated by message and request id. Claude Code keeps about
  30 days of local logs, so older usage is missing.
- Antigravity: the `gen_metadata` usage of each model call in
  `~/.gemini/antigravity{,-cli}/conversations/<id>.db` for conversations whose workspace is the
  repository or one of its worktrees. Conversations without a local database are unavailable.
- Git: `git log --numstat --no-merges` on the release branch; binary files are excluded and generated
  sources are included.

Totals add cached input, uncached input and output; keep cached input visible, because it is most of
the total. Read only numeric usage fields and session metadata, never prompts, transcripts or
credential files. The ledger is a lower bound for one machine. It describes work that went into
Lumen; it is not evidence that Lumen saves a consumer's tokens.

## App-scale pilot

[`examples/ai-benchmark`](../examples/ai-benchmark/README.md) records one app-sized build per approach:
isolated headless Claude Code agents with the same spec, model, effort, tools and preinstalled
scaffold. One wrote every component itself, one used `@santi020k/lumen-react` with its README and
types, and five used the `lumen-ui` skill and local MCP server: before the fixes those runs
prompted, and after each of four rounds. The last two rounds also had the Lumen CLI, and in the
last one the MCP server registered only the tools the project uses. It extends the question to a
multi-screen application, where reuse could outweigh discovery. With one run per approach it is a pilot, not a result under this protocol; run three or
more per approach before publishing a claim.

## Lumen 7 acceptance bar

Lumen 7 succeeds for AI agents only if an agent with Lumen does at least as well as the same agent
without it. On an app-scale build, with three or more runs per approach and the same model, effort
and spec, Lumen's median must meet all of these:

- Total tokens no higher than the vanilla build's median.
- Functional checks and axe results no worse than vanilla.
- A blind visual polish score of 8 or more out of 10.
- No more than 50,000 characters of MCP results per build.

[`examples/ai-benchmark/v7-round`](../examples/ai-benchmark/v7-round/README.md) runs this comparison
against vanilla and Lumen 6.1.0. Until a round meets the bar, describe Lumen's AI support by what it
measured, not as a saving.

The [18 December 2026 round](../examples/ai-benchmark/v7-round/README.md#results-18-december-2026)
doesn't meet it. Lumen 7 matched vanilla on checks and axe (24 of 24, no violations) and had the
best median review (8.0 of 10, picked best in two of three runs). It missed the rest: about four
times vanilla's tokens (965k against 243k), 64.3k characters of MCP results, and a median visual
polish of 7. Against Lumen 6.1.0 it cost 25% less and used 34% fewer tokens. Most of the gap to
vanilla is requests: 16 at about 80k of context against 7 at about 48k.

### What to measure next

In the [same round](../examples/ai-benchmark/v7-round/results/2026-12-18/results.md), the
`lumen7-next` server fit all requested contracts into one response. Median requests stayed at
16, MCP output reached 62,000 characters and total tokens reached 992,000. That arm received
no blind review. Fewer deferred names alone did little to close the gap.

The next candidate combines web setup and selected component contracts in one
[`lumen_get_components` call](../packages/mcp/README.md#recommended-agent-workflow) with
`includeSetup: true`. It keeps the examples, signatures, defaults and keyboard guidance, leaving
out repeated descriptions. The local server limits inline project context to 2,000 characters
and shows up to five example values per variant finding. The validator still compares every
variant it scanned.
The dashboard regression in [tools.test.ts](../packages/mcp/src/tools.test.ts) asks for setup
and 27 contracts without deferrals. The 50,000-character acceptance target counts **all** MCP
results for the build, including discovery, compatibility checks, icons and validation.

Use the same model, effort, fixture and blind review for the next three-run comparison. Record
the first write, model requests, peak context, MCP results by tool, deferred names and searches
for icons. Inspect the details flagged in the [first](../examples/ai-benchmark/v7-round/results/2026-12-18/judge-r1/unblinded.json),
[second](../examples/ai-benchmark/v7-round/results/2026-12-18/judge-r2/unblinded.json) and
[third](../examples/ai-benchmark/v7-round/results/2026-12-18/judge-r3/unblinded.json) reviews.
Check the active navigation state, warning contrast, alignment of numeric columns, space
between labels and meters, chronological ordering and wrapping at phone width. The earlier
scores describe the earlier server. The combined setup path still needs a measured round.

## Guess the API

Models don't know Lumen from training, so whatever they guess costs a lookup or a failed build. In
December 2026, three models were each asked twice, with no tools and no documentation, to write a
Lumen React settings screen. The result was type-checked against the real package types. The models
wrote shadcn/ui and Radix vocabulary:

| Guessed in  | Names Lumen doesn't export                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| 6 of 6 runs | `TableHead`, `TableBody`, `TableRow`, `EmptyState`, `IconButton`, `AccordionItem`                                                              |
| 5 of 6      | `DialogContent`, `DialogDescription`, `AlertDialogContent`, `AlertDialogAction`, `TooltipTrigger`, `AccordionTrigger`, `AlertTitle`, `NavLink` |
| 4 of 6      | `DialogTrigger`, `TabsContent`, `SelectTrigger`, `SelectItem`, `TableHeader`, `AvatarImage`, `AvatarFallback`, `Text`                          |
| 3 of 6      | `RadioGroupItem`, `FormField`, `ThemeProvider`, `useTheme`, `Heading`, `Toaster`                                                               |

Wrong props followed the same pattern: `onCheckedChange` and `label` on `Switch` and `Checkbox`,
`tone` on `Badge` and `Alert`, `leftIcon` on `Button`, and `type` on `Accordion`.

Every guessed name has a Lumen equivalent, usually a native element inside the Lumen wrapper. So
`lumen_validate` now names the Lumen form of each, with an example (`unknown-component` and
`unknown-prop`), and `lumen_get_setup` for React lists the mapping. Agents can write first and let
the validator correct them instead of looking up every part. Renaming Lumen to match, such as adding
`TabsContent` or `DialogDescription`, stays a maintainer decision in the
[open backlog](feature-roadmap.md#open-backlog).
