# Contributing

Thanks for helping Lumen stay sharp. This guide covers the working loop; public project context lives
in [README.md](README.md), and AI-specific instructions live in [AGENTS.md](AGENTS.md).

## Feedback and support

Use [Ideas](https://github.com/santi020k/lumen/discussions/categories/ideas) for suggestions,
[Q&A](https://github.com/santi020k/lumen/discussions/categories/q-a) for usage questions, and the
[bug form](https://github.com/santi020k/lumen/issues/new?template=bug-report.yml) for defects and
accessibility problems. Search existing conversations before posting. Reports are public; use
[SECURITY.md](SECURITY.md) for suspected vulnerabilities.

Accepted ideas link to implementation issues on the [public roadmap](https://lumen.santi020k.com/support#roadmap).
Follow the [community feedback workflow](docs/community-feedback.md) when reviewing feedback, linking work,
and recording the release that ships an improvement. Votes inform priorities without promising delivery.

## Community themes

Start with the [web theme authoring guide](docs/community-web-themes.md). A community theme can ship independently of Lumen. Authors own the stylesheet, compatibility notes, license and release cadence.

1. **Support authors today.** Keep the downloadable starter and the playground linked. A new author should be able to rename the theme, use it alongside a built-in preset and hand it to a second project without editing a Lumen package.
2. **Simplify export if authors get stuck.** The playground currently exports one scheme at a time. If assembling the two exports is a recurring problem, add a named, two-scheme CSS export there. Qualify it by installing the output in a clean consumer and running the same light, dark and nested checks as the starter.
3. **Grow discovery with submissions.** Begin with the existing opt-in showcase. Consider a searchable directory once there are enough independently maintained themes to browse. Entries should point to a version, license, tested adapters and preview, with a way for the author to update or withdraw the listing.

## Local Setup

For the full workspace, use Node.js 22.23.4+, 24.15.0+, or 26+ and the pnpm version pinned in
`package.json` (currently 12.30.1). The installed Astro toolchain requires at least Node.js 22.23.4
for the docs app. This contributor requirement does not change the supported runtimes of published packages.

```bash
pnpm install
pnpm run hooks:install
pnpm run dev
```

Install [Quality CLI 6.0.0](https://github.com/santi020k/quality/releases/tag/v6.0.0) before running the hook installer.
`.quality-version` pins that release. Git hooks prefer the exact pin and can fall back to a newer stable
release when it is unavailable. Quality 6 treats warnings as failures and needs a `reason` beside every
`required: false`, `check: false` or `enabled: false` in `quality.yml`. The `reported` and `off` shorthands
cannot carry one. Run `quality doctor` after changing `quality.yml`.
The docs app is the fastest way to inspect components while working. Use the
[repository map](docs/repository-map.md) to find the source of truth for a package, script or generated
file before changing it.

## Change Workflow

1. Check the current state with `git status --short`.
2. Keep the change scoped to the affected package or docs area.
3. Update tests or examples when behavior changes.
4. Run the smallest useful validation command.
5. Add a change file with `pnpm changeset` for user-visible package changes.
6. Use the pull request template and note any commands you could not run.

`pnpm changeset` runs `quality release add`, which writes a Markdown change file to `.changeset/`.
Name public packages only: private workspace packages such as `@santi020k/lumen-templates` are not
released, and Quality rejects a change file that names one. Run `quality release status` to confirm
the pending release plan. The release-scope tests also check that the pending change files resolve.

## Recipe or component

Lumen aims to be the most complete library its consumers could want, so when a composition saves
them real work, ship it as a component. Prefer a component when any of these holds:

1. **Two consumers or a clear need.** Two projects build their own version, or the surface is one
   most products need (an About screen, a feedback form, a settings row). Record the consumers in
   the [open backlog](docs/feature-roadmap.md#open-backlog) item when there is one.
2. **Wiring consumers would repeat.** It coordinates state, focus, validation, confirmation,
   accessibility relationships, or a change of form across its parts.
3. **Polish consumers would skip.** It bakes in details that copies drift on: input limits,
   loading and error states, Dynamic Type, reduced motion, localization hooks, test identifiers.

Keep it a recipe (a documented example, a [consumer UI recipe](docs/consumer-ui-recipes.md), or a
`lumen add` starter) only when it carries product rules no other project shares, such as domain
validation, review workbenches or imports, or when every project would configure it differently.

A component can start on the platform that needs it. A native-only component is fine: name the
platform in its README entry and record the missing adapters in the backlog, so parity is a plan
rather than a blocker. When a web adapter ships it, Astro, React and Elements share a contract in
`packages/core`, and Dioxus ports it (`pnpm run check:dioxus-coverage` requires a port for each
registry component).

Shape every component the same way:

- Take labels, links and actions as parameters, so every product localizes and routes it in its
  own way. Use Lumen's own types and tokens rather than any consumer's store or helpers.
- Add a mode to the component that already owns the surface, plus small companion parts, before
  wrapping several components in a new one. Keep every part public and usable on its own.
- Put shared behavior in a core controller or a tested model, and let each adapter own its
  lifecycle.
- Prefer platform features such as popover, dialog and details, so the component keeps its basic
  behavior without JavaScript.
- Migrate the recipes, starters and consumer copies that motivated it in the same release, so they
  don't drift from the component, and remove the backlog item.

**Worked example: the responsive Sidebar.** The 2026-11-30 consumer survey found six projects
building their own sidebar items and settings rows, and a sidebar that collapses on narrow screens
came up with them. The `dashboard-shell` and `docs-shell` starters showed the cost: each rendered its
navigation twice, in a Sidebar on wide screens and in a Sheet on phones, with hand-written open and
close code. Lumen 6 added a mode and one part rather than a new component: `Sidebar collapse="sheet"`
becomes a native popover below 48rem, and `SidebarTrigger` opens and closes it.
`createLumenSidebarController` in core closes it after a link is chosen, when focus leaves it, and
when the window widens. Both starters moved to it in the same release and now render their
navigation once.

## Validation

The [consumer regression fixtures](docs/consumer-regression-fixtures.md) describe which local
applications cover each consumer architecture and how they are verified.

Common commands:

```bash
pnpm run check:affected
pnpm run build
pnpm run typecheck
pnpm run test
pnpm run lint
pnpm run validate
```

Use `pnpm run check:affected` for the normal development loop. It compares the current branch with
`origin/main`, runs build, typecheck, and tests only for changed packages and their downstream
consumers, then lints and spell-checks the changed files.

### Before pushing

Install the managed hooks with `quality hooks install` after cloning. Every push runs the steps in
`quality.yml` in order and stops on failure. Use `quality ci plan` to inspect them, `quality ci local`
or `pnpm run pre-push` to run them without pushing, and `quality ci local --step N` to reproduce a
failed step. Keep this list aligned with the workflows when adding a check.

The hook validates the workspace before Rust and Swift. Formatting and spelling run once
inside validation, before the build. The full Pawl lint still runs after the build.

In `validate:repo`, groups of independent checks run up to four at a time. Each group reports
steps as they finish and waits for all of them before continuing. The first group checks generator
output and fixtures. After the build, contract and baseline checks run together. The release
tests keep their original order. Plugin checks follow MCP evaluation, and the registry, Dioxus
and GPUI checks follow lint. Security and the publish dry run must pass before the web and React
Native consumer checks run in separate temporary directories. The MCP package check runs last.
Set `LUMEN_VALIDATION_CONCURRENCY=1` to run these steps in order.
Only add steps that leave the checkout unchanged and use separate fixtures. Update the reviewed
set in `scripts/run-validation-steps.test.mjs` with each addition.

The workspace step runs `pnpm run validate`. If it already passed on the same clean tree, this step
restores the build outputs from the workspace cache where available. The validated trees are recorded
in the shared Git directory, so any worktree of the checkout can reuse them. A task validated in its
own worktree and fast-forwarded into the release branch has the same tree there. Each record also
includes a digest of the installed pnpm layout, ignored environment files, the Node.js version,
platform, architecture and runtime settings. Validation runs again when any differ. A new commit with a different
tree, a checkout with local changes, or an edit made during the run always gets a full validation.

After the build, `node scripts/validation-source-checks.mjs` runs `typecheck`, `test:validate`
(including the web coverage thresholds), `lint`, `lint:astro` and `lint:knip` in that order, one at a
time, and stops at the first failure. The shared Git directory keeps each check's last successful
result, including after a task worktree is removed. A later `pnpm run validate` can reuse it without
an age limit when that check's inputs and runtime match. Each check includes every tracked file
except the reviewed exclusions in `scripts/validation-source-checks.mjs`. Keep files read by
Vitest fixtures, generators and shared configuration in the key. For example, a change to
`CONTRIBUTING.md` still gets root lint, while all five checks can reuse their passes. A Swift
implementation edit reruns Vitest because some tests read Swift sources. The runtime includes Node.js,
pnpm, the executable search path, installed dependencies and ignored `.env` files. Each validation
writes its own start marker in the current worktree. The marker must be less than four hours old
and match the exact clean tree and runtime.
The build and every other step still run. CI, standalone `validate:repo` or check runs, manual
Quality steps, local changes, untracked files, index flags and unreadable inputs always run fresh.

For a clean checkout, motion, interactions, visual and accessibility tests share a read-only
Astro build under `apps/docs/.astro/shared-docs`. The key includes the Git tree, Node runtime,
public environment variables, CI mode and docs environment files. Each suite starts its own
server. Dirty checkouts, standalone suites and deployment preparation keep separate builds.

To investigate mobile budget failures before another push, use
[`pnpm run diagnose:mobile-performance --build`](docs/continuous-validation.md#fast-mobile-diagnosis).
A diagnostic never counts as a required measurement.

Right after workspace validation, the hook installs the browsers and prepares and verifies the
docs deployment. It runs the standard mobile audits for docs and Dots one at a time, before
Rust, Swift, motion, screenshot and device checks. Turbo restores the Dots build from the
workspace step when its inputs still match. Each audit has a separate retry record, so a
verified retry can reuse the result for the site that passed.

After the Swift package tests the hook runs six checks in sequence. It checks motion primitives,
then runs the motion suite in desktop Chromium, mobile Chromium and WebKit, then checks route
delivery and the packed subscribe form. WebKit needs a quiet machine for reliable animation
timing. Each check reports its own result, so a failed WebKit run can reuse passes from the
other browsers on a verified retry. Run `bash scripts/pre-push-web.sh motion-webkit` to
reproduce that failure or `bash scripts/pre-push-web.sh motion` to run the whole group.

The MCP smoke test, web coverage, interactions, framework and Figma checks, and accessibility
and recipe tests each run as a separate member of the platform schedule described below.

Rust runs in three phases. The preflight checks formatting, shared code and advisories. Right
after it, `bash scripts/pre-push-rust.sh lint` runs Clippy and the minimum Rust version checks,
before the Swift package tests. Later, `bash scripts/pre-push-rust.sh tests` runs the
tests, documentation, target checks, feature sizes and packaging. `crates` still runs lint and
then tests. A failed Cargo command prints its crate, script line, exit status and a
`(cd … && cargo …)` command to rerun it, without the environment.

After the screenshot comparison, one platform schedule runs the Rust tests, Node compatibility, the web
suites, the Apple consumer, Watch and device checks, the Android package and device checks, and
the React Native captures. It runs up to three at a time on a machine with at least 12 cores and
22 GiB of memory. Smaller machines run up to two, limited by available cores. The Apple and
Android device checks start first, beside Node compatibility when capacity allows.
[`scripts/lib/push-schedule.mjs`](scripts/lib/push-schedule.mjs) lists the same checks as
`quality.yml` and keeps the following work separate.

- Package builds and their readers run one at a time, so no check reads `dist` while another
  rebuilds it. They wait for Node compatibility and are skipped when it fails.
- Playwright clears `test-results/` when it starts. The schedule sets
  `LUMEN_SCHEDULED_CAPTURES=1` for its members only, so their native and React Native captures
  keep failure evidence under `.cache/native-captures/` and the browser suites may run beside
  them. Standalone and GitHub runs keep `test-results/`.
- The Android checks share Gradle outputs, the iPhone, iPad and Watch UI tests share the
  simulators, and the Figma plugin checks share their outputs.

To inspect an interrupted push, run `tail -60 "$(git rev-parse --git-path lumen-pre-push.log)"`
in the worktree that started it. Grouped checks log their start and outcome with a UTC timestamp
and process ID. Only verified passes in the shared cache can authorize reuse.

A failed member prints its exit status, duration and the `bash …` command that reruns it. The
summary lists each result and duration, including which checks were reused or skipped.
Accessibility, editorial, product workflow, portable editorial and rendered audit checks each
have their own result. A failure in one leaves the other suites eligible for reuse. Run the
printed `bash` command to reproduce a single failure without recording a pass for a push.
Retry the push to reevaluate all checks. The helper in
`scripts/lib/parallel-hooks.mjs` comes from Quality's `quality hooks parallel-helper`
command. Lumen also keys the exact files excluded from source checks.

The targets are under two hours for a full release from validation through publication, under
10 minutes for an incremental local push and under 15 minutes for a retry through CI.
[Measure release time](docs/continuous-validation.md#measure-release-time) with
`pnpm run report:release-timing`. Use `quality ci history` and the schedule summary to find
slow local checks. A new tree still requires workspace validation. A slow check or a changed
input can take a retry over budget. There is no time-based exemption.

For a slow push, compare the hook’s elapsed time with the checks on its longest dependency
path. Parallel jobs overlap, so adding their durations overstates the delay. For docs deployments,
compare the plan, build, deploy and verify jobs separately. The deploy job includes the upload
and live checks. Its duration alone cannot tell you how much time the Quality CLI adds.

A verified single-branch push can reuse a successful source check across linked worktrees
while its inputs match. Git's common directory keeps separate passes for each command, destination and input key without
a time limit under `lumen/cache/pre-push/`. Each check explains its decision. A retry may have the same push base
or start at the last verified commit on that destination branch. A hit keeps the original
time. Multiple refs, manual runs, failures and uncertain input identities run fresh checks.

The first push of a branch checks the full native catalog. On a verified single-branch creation
or update, Apple and Android can resume completed screenshot groups after an interruption.
Each saved group must have passed comparison. Resumed runs still compare both full appearances
when checking the full catalog.

Edits confined to Playwright visual, framework, accessibility, editorial, product workflow or
rendered audit suites preserve matching Apple and Android device results and raw screenshots.
Shared fixtures still invalidate those results. The Apple consumer builds also reuse passes
after unrelated Rust, Compose, motion spec or site presentation changes. Their identity includes
the CocoaPods version. Conversely, changes limited to Apple playground sources or UI tests,
or the Android playground app's source tree, preserve matching browser motion, interaction,
framework, audit and mobile performance results. Changes to shared previews, store assets
or catalogs still invalidate them.

The four recipe and rendered audit suites use Turbo to restore matching package builds
from the compatibility step. Node.js, pnpm, platform and architecture all contribute to the
runtime key. Each suite still prepares its own fixtures and runs Playwright.

The command, runtime settings, toolchain and all reviewed inputs must match. Capture checks
also key the comparison revision and selected screens. The [device checks](docs/playgrounds.md)
can compare verified images before starting a simulator or emulator when their other device
tests have a matching pass. A focused capture cannot stand in
for the full catalog. Native and Rust checks can reuse results after changes confined to
web presentation files. Shared code, registry data, references, scripts and dependency pins
stay keyed. Browser suites, Rust checks, mobile budgets, Watch, Swift, Android and React
Native results have separate records. The two mobile audits still run one at a time.
Review `scripts/lib/push-retry.mjs` and `scripts/pre-push.test.mjs` when a dependency changes.
The opt-in helper is checked in so the existing Quality CLI pin can run it.

Dependency setup, release checks, Rust advisory checks, visual baseline comparison, deployment
preparation and live audits run on every push. GitHub evaluates reuse independently.

- Install the pinned Quality and pnpm versions and the workspace dependencies. The hook installs
  matching Playwright browsers and caches the pinned Rust audit utility in the user cache. It
  checks Node 22 and 24, using the active runtime and a second runtime from nvm or pnpm.
- Release branches resolve the packages pending publication. Feature branches check change files
  against `origin/main`. A GitHub pull request label is unavailable to the local hook.
- Install stable Rust with Clippy, rustfmt, the `wasm32-unknown-unknown` target and the crates'
  minimum toolchains. Build products stay under the user cache outside the checkout.
- On macOS install CocoaPods and a stable full Xcode with its iOS and watchOS simulator runtimes.
  The hook uses the newest installed stable Xcode, as Apple CI does, and never selects a beta or
  release candidate. Set `DEVELOPER_DIR` to choose another stable Xcode. The hook creates
  disposable Watch, iPhone and iPad devices on the newest installed runtime that the selected
  SDK supports. The Swift package check also requires a verified App Store toolchain. Release
  approval still requires the verified CI toolchain. Other systems leave Apple and Darwin
  screenshot checks to macOS CI.
- For Android install JDK 21, SDK command-line tools, platform-tools, platforms 37.0 and 37.1,
  build-tools 36.0.0, the React Native NDK, the emulator and the Android 35 Google APIs image
  for the host architecture. Set `ANDROID_HOME` and `JAVA_HOME` for custom installations.
  The device tests run in a separate emulator with a private data directory. Gradle builds
  the test APKs. The hook runs each one through the private adb server and requires a
  successful test count for every module with instrumentation tests.

Run the gate from the revision you intend to push. Local checks do not sign, publish, change
production data or replace CI approval of the exact revision.

Set `TURBO_SCM_BASE` and, when needed, `TURBO_SCM_HEAD` to compare another range. Use the individual
`build:affected`, `typecheck:affected`, `test:affected`, and `lint:affected` commands when iterating
on one kind of check.

The October 2026 rollout benchmark compared the same Turbo task set with and without `--affected`
at 50% concurrency on macOS arm64 (pnpm 12.8.1, Turbo 2.11.7). A docs change selected 13 tasks:
49.84 seconds affected versus 90.72 seconds full, a 45.1% reduction with empty task caches.
An Elements change selected 20 tasks: 53.73 versus 90.86 seconds, a 40.9% reduction.
Two warm runs per mode showed no meaningful improvement (medians between 1.62 and 1.79 seconds).
These measurements quantify the existing Turbo selection, not total hosted CI duration. Compiler
caches were prewarmed equally and remote caching was disabled; installation and separate repository,
platform, and release gates were excluded. The isolated fixture normalized generated OG cache
fingerprints without changing content or image bytes. Full `pnpm run validate` passed separately.

The canonical `pnpm run typecheck` also checks the local Figma Code Connect templates and their
shared ambient types with `pnpm run typecheck:figma`.

The docs check excludes the generated, ignored Expo preview bundle under
`public/native-previews/react-native-live`, just as it excludes `dist`. Its authored sources are
checked by the React Native playground's own TypeScript commands. Checking that minified output
again consumes excessive memory and reports generated-code hints without validating source types.

The standalone Astro starter has its own dependency manifest and lockfile. Root development
dependencies supply Astro and the workspace adapter for cold docs checks and Knip analysis; Knip
explicitly includes the starter's configuration, routes, and sources. The downloadable project
continues to install its own published dependencies independently.

Knip treats the CLI's installable recipe scripts and standalone styles as explicit asset entries.
The CLI is not an Astro application, so its Astro application-discovery plugin is disabled; its
existing TypeScript/CSS analysis scope is unchanged. Installed Astro and React recipes are checked
through their consumer fixtures, while the Elements recipe entry scripts use a development-only
adapter dependency for analysis. Template dependencies remain consumer-owned at runtime.
The explicitly listed Elements recipe sources, including the adaptive overlay, allow that declared
consumer adapter in the unpublished-import rule. All other imports remain checked. Keep this
exception aligned with registry dependency metadata and the portable/adaptive consumer checks;
adding an adapter to the CLI's production graph
would incorrectly make every CLI installation install that adapter.

The Next.js smoke app runs type checking after its own build so the two tasks do not overwrite
the same generated route types during combined checks.
Turborepo caches its production build output while excluding `.next/cache` and `.next/dev`;
those mutable directories must not be restored as production artifacts.

Use `pnpm run validate` for broad cross-package changes, release work, and final confidence before
publishing. It intentionally remains exhaustive.

Pull request CI classifies changed paths before starting platform jobs. Web packages, React Native,
SwiftUI, Compose, browser suites, playground captures, MCP checks, package smoke tests, and bundle
budgets run only when their owning sources or shared foundations changed. Classification uses the
PR merge base and includes deleted paths and both sides of renames, including unusual filenames.
Invalid history stops classification instead of producing an empty selection. The release canary uses
the same package boundaries; dispatch it manually when an explicit full web, Swift, and Compose
qualification run is required.

Apple CI also classifies ordinary pull requests before allocating macOS runners. Web component
changes retain the docs and framework visual checks without compiling unrelated Swift or React
Native consumers. Native sources and capture baselines select their owning checks. The pnpm lockfile and
workspace file select the React Native consumer and the screenshots, not the Swift and capture jobs,
which use no npm package; a regression test fails when a Swift script imports one. Rust crates select only
the docs screenshots. Shared foundations, workflow tooling, and unmapped paths select the complete Apple
suite. Every existing named check remains present: unaffected modes verify the successful classification on Linux. Missing
classification, invalid outputs, and incomplete selected capture shards fail the gate.

Keep a release PR in draft while iterating. By default it defers Apple checks. For early feedback,
add `ci:preview` before the next draft push to run affected Apple checks. Marking it ready runs
the full suite even if the label remains. Each new ready revision needs fresh qualification.
Draft results cannot qualify for signing. Return to draft before further development pushes.

Ready same-repository `release/` pull requests, including Quality's `release/next`, and manual Apple runs
continue to execute every Apple check on macOS. Signing additionally requires `Apple full qualification`,
which succeeds only after every selected native and visual surface has run; unaffected PR check results
cannot stand in for full release evidence. The complete release validation and exact-revision
provenance checks remain required. The path classifier remains deterministic; keep its ownership
rules and regression tests aligned when adding inputs.

### Linting and formatting

[Pawl](https://pawl.santi020k.com) 0.6 owns linting and formatting for the whole repository and
runs once from the root. Packages have no `lint` scripts and Turbo has no `lint` task.

- Biome 2.6.8 lints and formats JavaScript, TypeScript, JSON and CSS: two-space indent, single
  quotes, no semicolons, no trailing commas, 120 columns, and arrow parentheses only when needed.
- ESLint runs only the Pawl packs Biome can't cover: `typescript` (typed rules), `node`, `promise`,
  `astro`, `tailwind`, `react-hooks`, `next`, `vitest`, `yaml`, `jsonc`, `markdown`, and `pnpm`.
- The policy declares each test runner: `node:test` for `**/*.test.mjs`, Vitest for
  `*.test.ts(x)`, and Playwright for `tests/**/*.spec.ts`.

Change rules, ignores, and overrides in `pawl.config.ts`. `biome.json` and `.pawl/` are generated:
run `pnpm exec pawl sync` after changing the policy and commit the result instead of editing them.
`eslint.config.js` is a one-line `eslint({ root })` bridge.

```bash
pnpm run lint            # pawl check on the whole repository
pnpm run lint:fix        # pawl fix
pnpm run lint:affected   # Pawl and Tilde on changed files, Astro Doctor on changed docs templates
pnpm run lint:astro      # Astro Doctor on the docs app
pnpm run check:pawl      # repository-level gate
```

Run `pnpm run lint` after `pnpm run build`, because the typed rules read the built declarations of
workspace packages. `pnpm run check:pawl` covers files outside `apps/` and `packages/`, so it runs
before the full build. It first builds `@santi020k/lumen-core`, because the Astro starter's scripts
import it; `test:pawl` fails if a repository file starts importing another workspace package.
`ci:preflight` and `pnpm run validate` run it, and Quality runs it as the required
`pawl` task; `quality check --only pawl --require-checks` exercises that integration.
`pnpm run test:pawl` covers its reporting.
It rejects a Pawl baseline, warnings, and runs where Biome or ESLint didn't execute.
The pre-commit hook runs `pawl fix` and Tilde on staged files. `pawl fix` fails on every finding
it can't fix, with the same exit code as `pawl check`, so a second check would only repeat it.

`lint`, `lint:fix`, `check:pawl` and the pre-commit hook set `NODE_COMPILE_CACHE` to
`node_modules/.cache/lumen-lint`, so Node reuses compiled bytecode for the linters and starts faster.
The cache holds only compiled code, never lint results, so each run still checks all selected files.

Warnings fail every check and no baseline is accepted. Fix the code instead of suppressing a rule;
a necessary suppression needs a one-line reason beside it.

[Astro Doctor](https://doctor.santi020k.com) checks the docs app's templates, and its warnings fail
too. `apps/docs/.astro-doctor-baseline.json` records the 39 findings that predate it, mostly
`set:html` on build-time markup in internal fixture pages. Remove an entry when you fix its finding
and never add one for new code; `astro-doctor baseline prune` drops the entries that no longer match.

After generation, docs compare social cards by content, copy changes, remove obsolete cards
and update only pages whose image URLs changed. The docs `postbuild` runs `santi-og audit`, which fails the build on social image and metadata
errors. Quality's `og-audit` task reports the same audit by route after `validate:repo` builds the
docs; after a docs build, `quality check --only og-audit` runs it alone.

Generators pass their output through `scripts/format-generated.mjs`, so generated files match Biome
and their `--check` modes compare formatted content.

Biome ends Astro front matter at any line starting with `---`, even inside a template literal. Keep
code samples like that in TypeScript modules under `apps/docs/src/data/snippets/`.

### Reusing pull request checks

Mobile performance checks keep both site names on pull requests. Changes confined to one
site's routes can skip the other site. Shared code, including the docs components used by Dots,
selects both. Only a real measurement can establish a reusable pass. Manual runs and
`ci:full` measure both sites. Phone playground source edits keep Swift package and capture
coverage without running watchOS UI tests. Full Apple release qualification stays mandatory.

CI, mobile performance, Apple native checks, Dioxus, GPUI, Figma and release canaries use
[Quality’s incremental planner](https://github.com/santi020k/quality/blob/main/docs/incremental-ci.md).
The seven workflows use the pinned Quality 6 action and a 168-hour reuse window.
The first step of the Plan job records the pull request base for later runs.
Local policy fixtures exercise the same planner with `quality ci incremental plan`.

Each workflow reads its
`scripts/incremental-*.json` file from the checkout. CI and Apple run the planner as a step of their
existing classification jobs. The path classifier still decides which checks apply, and the planner
only decides whether a selected check can reuse an earlier success.

The configurations use the v5 `lanes`, `steps` and `needs` fields. Android device suites,
accessibility shards, browser tests, Swift checks and GPUI examples each reuse successful lanes.
The planner's `matrix` output lists the lanes to run. A framework
test edit reruns only the framework lane. MCP evaluations share the compatibility inputs. The
`mcp-evaluation` entry requires a successful evaluation step in the `Build workspace (22.x)` job.
The workspace build, snapshot and security checks keep their existing gates.

Apple placeholders report success on Linux without running a suite, so they never count as evidence.
Each Apple check lane needs a successful `Run equivalent Apple gate` step. The capture build, all four
groups and the `Compare the complete native catalog` step of **Apple captures** count only together,
because `needs` links them. A focused comparison never supplies full-catalog evidence. A skipped
step looks back to the last real execution. Missing or ambiguous evidence requires a fresh run.

The seven PR policies set `maxAgeHours` to `168`. The planner looks through up to 30 recent
workflow runs for the branch and accepts only runs created less than seven days earlier. If no eligible success remains,
the selected checks run again. Results must
come from the same PR, workflow and base. The planner compares the last successful ancestor
with the new head. Missing evidence, a failed lane or an uncertain comparison triggers a retry.
GitHub can update its hosted images independently of the repository. Add `ci:full` before the next run to
disable reuse within the selected scope. The configuration and workflow files are shared inputs,
so editing either one reruns every job.

An unmapped path reruns every job. Map each input to the jobs or lanes that read it and replay
representative updates in `scripts/ci-reuse-policy.test.mjs`. The Astro starter has a separate
workspace, so changing its dependencies selects web checks. Root workspace dependencies still
invalidate every result. Motion and Figma specs select their own browser lanes. The first
accessibility shard also owns the editorial, product workflow and rendered audit suites.
Release qualification, including the full Apple suite, still requires fresh evidence.

Each participating workflow’s `run-name` shows its purpose and the PR number or ref name.
The Actions API can update the nested PR head and base on earlier runs when the branch
moves, so every configuration sets `baseFromPlanStep`. The job named exactly `Plan` starts with
`Record PR base ${{ github.event.pull_request.base.sha }}`, which also links the short base SHA
in the run summary. The planner reads the base from that step and the tested commit from
`run.head_sha`. A run needs exactly one successful record step, in a successful `Plan` job on its
own head. Runs without a matching base cannot authorize reuse. Keep the step first and keep the
`Plan` name unique in each workflow.

Each display name may belong to only one configured job. Keep job, lane and step names in the
configurations aligned with the workflows. Review the **Incremental CI** summary on the first PR and
its next update. A docs page edit should rerun browser and accessibility checks while retaining
successful Android results. A lockfile change invalidates reuse.
Apple uses the Swift, capture and check nodes of `quality-impact.json` through
`scripts/incremental-apple.json`.
On development PRs, Swift test changes alone select their package, Watch or phone test targets.
Refreshes of known Apple light WebP references can use two groups with both phone and tablet
navigation checks. The manifest may change only for those components. Shared Swift source, new
or unmapped references and unavailable manifest history keep the full catalog. Full qualification,
release canaries, preflight and publication still use their existing gates.

Dioxus, GPUI and Figma each plan once per PR run before scheduling their independent checks.
The Rust crate jobs still regenerate and package on every run. Compatibility checks, examples
and platform builds can reuse results. Changes to mirrored GPUI sources also select GPUI CE.
Figma packages the current revision only after the gate verifies both native exports. Pushes and
manual runs require fresh exports. The Lighthouse gate requires both site decisions to succeed.
A skipped measurement cannot establish a new baseline. Security checks keep their existing triggers.

Run `pnpm run test:release-workflows` for local replay fixtures. See
[release readiness](docs/release-readiness.md) for parity and evidence checks and
[continuous validation](docs/continuous-validation.md) for flaky reports.

### Quality impact adoption

All shared Quality workflows and setup actions are pinned to the published v6.0.0 source revision
`f7607c02b5cb73387f4c689429cb3a1be291c6a5`. Workflows that run the CLI itself use
`santi020k/quality/actions/setup-quality`, which installs the checksum-verified release that `.quality-version`
pins. CI's build job runs `quality stack check`, which fails when one of the santi020k tools is
outdated, incompatible, or deprecated for that release, or when its setup is missing. The separate
**Quality impact plan** workflow records a shadow plan
for each pull request without installing the Lumen workspace or delaying the existing CI lanes.
Same-repository release branches and manual runs request the full configured graph. Invalid policy
fails; unknown/shared paths or unavailable comparison history select every configured surface.

`quality-impact.json` records workspace and native ownership, consumers, and prerequisites. This is
a candidate coverage map, not a replacement for the complete `pnpm run validate`, platform workflows,
or release approval gates. Its commands require their existing platform toolchains. Do not execute
its batches automatically or narrow release qualification until repository contracts, browser suites,
artifact ownership, and every required result have been mapped and qualified against full runs.
Turbo still controls workspace task caching; Quality plans do not authorize reuse of arbitrary
results or release artifacts. Reviewed change files remain the source of version intent and changelogs.

```bash
quality impact plan --base origin/main --head HEAD --format json
quality impact plan --full --format json
node --test scripts/quality-impact.test.mjs
```

The integration tests require the Quality release that `.quality-version` pins on `PATH`, or its
absolute path in `QUALITY_BIN`.
They cover consumers, shared foundations, unknown paths, renames, deletions, empty changes, full
selection, and malformed policies. Restore the existing full workflow if a selection cannot be proven;
an empty or failed plan must never stand in for passing validation.

### Retrying deployments

Run **Retry failed deployments** on `main` with the full current commit SHA. Choose one target or
leave `all` selected. The plan checks the latest run of each deployment workflow for that commit.
Only failed targets enter the matrix. A missing, successful, cancelled or active run is left alone.
Each lane rechecks the main head and run attempt before requesting GitHub's failed-job retry.
The summary links to the original runs. Check those runs for production approval and final delivery
status. A successful retry request only confirms that GitHub accepted the request.

The matrix never starts a first deployment. **Deploy Dots** still requires a manual request.
**Deploy MCP** still follows **Release** and checks the publication tag. For an expired archive,
start a fresh run of the affected workflow at the current approved revision.

### Docs deployment

Docs deployment starts with `quality deploy plan`, which compares the docs with their last
recorded deployment before anything is installed. The `deploy` section of `quality.yml` lists the
docs package, its workspace dependencies, and the repository files the build reads, so a commit that
changes none of them skips the build, and a failed deployment stays pending until a run delivers it.
When a new build reads another repository file, add it to the target's `inputs`; `quality deploy plan`
names changed files that no target uses. Dispatch the workflow with `force` after rotating a secret.

The build job builds once, then uploads a seven-day archive with its source revision and SHA-256
digest. Each build attempt has its own artifact name. The protected deployment job downloads the exact
artifact ID returned by its build job, rechecks release approval, and verifies both the archive and the
independently passed build-job digest before extraction. `quality deploy run` then writes
`release.json` with the commit, deploys to Cloudflare Pages, checks that the public pages answer and
serve that commit, and records a `production-docs` GitHub deployment. Quality's
`inspect-metadata` Action then reads the social and search metadata of the live home page and the
first pages of its sitemap with the OG version the catalog pins, and fails the job on errors and
warnings. Production runs serialize without cancelling delivery. Rerun failed jobs to retry delivery or live checks without rebuilding. If the artifact expires, rerun the complete workflow at the intended revision.
Every new workflow run builds fresh docs; clock, network, and Git metadata inputs are not assumed
cache-safe. The main-only deployment job caches dependency builds in a dedicated Turbo cache
namespace bound to the resolved Node, pnpm, OS, and architecture. It then runs the docs build directly,
so cached dependency outputs never substitute for fresh pages or the deployment archive. Social cards are the
exception: with the same renderer versions, the job restores the index of the last deployment's cards, and the
generator redraws each tracked card whose data, sources, configuration or bytes no longer match it. The docs performance workflow reuses browser binaries while refreshing system dependencies,
and reads the Turbo remote cache that CI populates. The deployment build is always fresh.
The docs and Dots mobile audits run independently. Both must pass for `lighthouse` to pass.

CI runs repository lint, workflow contracts, and dependency security before expensive builds.
Release CI lints apps and packages in parallel after the root lint in preflight. Both scopes
must pass. Node 22 checks the portable plugin artifacts.
Release canaries also check version, API, and coordinated release contracts in that preflight.
Preflight failures stop downstream jobs. Each browser shard stops at its first failed test
and lets the other shards finish. **Re-run failed jobs** retries the failed shards on the same
revision. On a PR update, Quality matches each canary shard by its number and the original
shard count. Retrying shard 3 of 4 still runs partition 3 of 4. Shard 1 has a separate result
when it also covers the framework, motion and delivery checks. Manual runs include every shard.
All accessibility tests remain covered across two CI shards or four release canary shards. Packed npm, browser,
Compose, and packed React Native Android checks run in separate lanes after preflight.
CI and the release canaries share some gates. For a pull request into `main`, the canary classifier
reports the gates CI already schedules for the same paths (`ci-preflight`, `ci-compose`, and
`ci-browser`), and the canary skips its copy of the preflight command, the Compose job, and the
conformance, motion, route-delivery, and subscribe-form steps. Manual canary runs and pull requests
into other branches keep every gate, and CI runs those jobs for release pull requests as well.
CI runs seven browser jobs. Two split the interaction suite, two split framework conformance
between Chromium and Firefox/WebKit, two split motion between Chromium and WebKit, and one
checks web coverage. The Chromium framework job runs the Figma adapter suite unless the Figma
workflow already passed that step for the same PR merge commit. Compose library gates
and emulator checks are separate jobs, because the device checks build the library from source.
History-dependent checkouts use `fetch-depth: 0` with `filter: blob:none`, which keeps every commit
and tag for merge-base and release checks without downloading old file contents.
The dedicated `pnpm run test:motion` suite also runs for ordinary and release pull requests,
covering primitive motion and reduced-motion behavior in Chromium, WebKit, and mobile Chromium.
Each motion job uses one CI worker so Linux WebKit has enough rendering capacity for real
animations. Other browser lanes retain their shared worker policy and parallel execution.
Motion checks build a dedicated production docs output and serve it through Astro preview, matching
the interaction suite instead of compiling routes during browser actions. Failed browser lanes retain
traces, screenshots, and reports for seven days.
Linux browser setup uses the runner's existing canonical HTTPS Ubuntu fallback when Azure or EC2
HTTP mirrors are present. It preserves other mirrors, package signatures, TLS verification, and
bounded network retries. Browser-cache hits still install the operating-system packages the browsers
need. apt reuses the package files earlier runs fetched, cached per runner image with older entries
as a fallback, and downloads only the files that are missing or out of date.
Quality's pinned pnpm setup action restores Turbo task outputs, while the Compose Gradle action and Java
setup restore Gradle dependencies. Cache hits accelerate work but never replace the required checks or release approval.
GitHub shares a cache saved from `main` with every pull request, but keeps a cache saved by a pull
request private to it. The `Seed CI caches` workflow therefore saves the pnpm store, Playwright
browsers, Compose Gradle dependencies, and Swift build directories from `main` whenever their inputs
change, using the keys the pull request jobs compute. It also runs daily, because the browser system
packages follow the runner image. The daily run also restores missing Swift caches by building
only the targets without a cache for the current Xcode build and manifests. Pull requests whose Playwright version, lockfile and Gradle files
match `main` then only read those caches, and Apple pull request jobs never write Swift builds. The Figma
exports save their Gradle cache from `main` for the same reason. Keep
the keys in both places identical; `scripts/workflow-scope.test.mjs` enforces it. Run the workflow
manually from `main` to reseed after GitHub evicts unused entries.
Workspace package tests run without a browser. The motion app's browser suite is its `test:browser`
script, which the motion lane of the browser contracts runs after building the preview. The accessibility
suite runs in two shards beside the build matrix, and the release canaries skip it when CI runs it for the
same revision. Release pull requests leave it to the canaries. The required `Build and validate (22.x)`
check requires the workspace builds, both release lint jobs on release PRs and the selected
accessibility shards.
The matrix limits concurrent Turbo tasks to half the runner's logical CPUs because each Vitest
suite uses two workers. `LUMEN_VITEST_MAX_WORKERS` raises that bound for a run that owns its machine,
as the CI coverage lane does. Parallel Playwright suites use two workers locally and up to four in
CI. The docs screenshot suite caps workers at two on GitHub's macOS runners to leave room for
Chromium to capture full pages. `LUMEN_PLAYWRIGHT_WORKERS` overrides these defaults. Node 24 runs
build and test only, while Node 22 runs the full task set. The native catalog check runs the Android
and Apple capture scripts in sequence because both launch a subprocess for each fixture interaction.
This keeps the capture checks within their individual timeouts under load.
Run `pnpm run ci:preflight` locally for the same early feedback; `pnpm run validate` remains the
complete release gate.
Linux browser setup configures 30-second APT connection/data timeouts and two retries per failed
file before installing system dependencies. When the image's mirror list contains the official
Ubuntu HTTPS archive, setup removes its repeatedly stalled Azure HTTP mirror entry and retains
the configured fallback entries. Package signature checks and TLS verification remain enabled.

The Swift API baselines cover `LumenUI`, `LumenTokens`, `LumenIcons`, `LumenPhone` and `LumenFonts`
on macOS, iOS, tvOS, visionOS and watchOS, plus `LumenWidgetUI` on macOS, iOS and watchOS.
Apple CI runs `pnpm run check:swift-package-candidate --check-api-baseline` to extract arm64 symbol
graphs from the clean tagged consumer's compiled modules. It reuses that run's products across
modules. No compiled consumer products are restored from cache.

Use `pnpm run check:swift-api-baseline` for a standalone source check. Baseline updates always
build repository sources. To regenerate one module, run
`pnpm run generate:swift-api-baseline --module LumenIcons` with its module name. The icon baseline
lists identical supported declarations once in `sharedSupported`. Each platform check includes
those declarations and its own classifications.

The screenshot planner in `scripts/capture-references.mjs` maps isolated phone examples and
reviewed component implementations to their consumers. Web example changes select the owning
component pages, including variant examples and interactive states in both themes. For instance,
the Astro Carousel also appears on the DeviceFrame page. Add every consumer when extending a
mapping. Shared styles, unknown changes, manual runs and full release qualification retain
complete coverage. Local push selection uses the whole branch diff against `origin/main`.

Playwright retries a failed visual test once. On Apple, Android and React Native, a pixel mismatch
retakes only the failing components in that appearance once and compares the original selection
again. A second mismatch, missing screenshot or invalid baseline fails the check. Native failure
artifacts include the first attempt in `retry-initial`. Retrying an entire Actions job manually
starts a new capture run.

The Swift consumer check builds up to two destinations at once with separate package and
build directories. Set `LUMEN_SWIFT_DESTINATION_JOBS=1` for sequential builds. Each widget
reuses its platform's app build.

Run `pnpm run test:visual` for documentation screenshots. It builds the dependencies and docs through
`prepare:visual` before starting Playwright, so the server-start budget covers only the preview
server. `test:visual:update` uses the same preparation. Direct `pnpm exec playwright test` requires
`pnpm run prepare:visual` first. Screenshot assertions and server-start limits remain unchanged.

The screenshot baselines live in the
[`santi020k/lumen-visual-baselines`](https://github.com/santi020k/lumen-visual-baselines)
repository, not here, because each refresh of the full-page set would add hundreds of megabytes to
Lumen's history. `tests/visual/baselines.json` pins the commit a Lumen revision was checked
against. `test:visual` and `test:framework-visual` fetch only that commit, and only their suite's
folder, into the ignored `.visual-baselines/` checkout before Playwright starts. To change
screenshots:

1. Run `pnpm run test:visual:update` or `pnpm run test:framework-visual:update`. Playwright writes
   the new screenshots into `.visual-baselines/`.
2. Run `pnpm run push:visual-baselines`. It commits them, pushes them to the baselines
   repository and writes the new commit to `tests/visual/baselines.json`.
3. Commit `tests/visual/baselines.json` with the change that moved the screenshots.

The checkout keeps unpublished screenshots: a suite won't move it to another pin until you publish
or discard them there.

`pnpm run test:a11y` likewise runs `prepare:a11y` before Playwright starts its preview server.
Preparation builds the docs dependencies, including the Expo web playground, through Turbo with
two concurrent tasks and reuses valid build caches. It then refreshes the embedded native preview
and builds the docs. Package compilation and static generation do not consume the server-start
timeout. The suite owns its preview server so an existing server cannot silently test another
checkout. Set `LUMEN_A11Y_PORT` to an unused port when another suite is running. For a direct
`pnpm exec playwright test -c playwright.a11y.config.ts` invocation, run `pnpm run prepare:a11y`
first with the same port. Test assertions and timeouts remain unchanged.

The framework conformance and visual scripts run `prepare:frameworks` before starting Playwright.
This builds the Next.js consumer and its dependencies through Turbo with two concurrent tasks;
compilation does not consume the preview server's startup budget. Run `pnpm run prepare:frameworks`
first when invoking either framework Playwright configuration directly. Use separate
`LUMEN_FRAMEWORK_CONFORMANCE_PORT` and `LUMEN_FRAMEWORK_VISUAL_PORT` values for concurrent checkouts.

Dependency age exceptions must identify the exact reviewed package version. Use a temporary exact-version exception for an approved security fix that cannot wait for
the normal 24-hour hold, then remove it once that hold expires. The
`http-cache-semantics@4.3.0` exception was retired after 2026-10-05 02:56:06 UTC; its fixed
version remains in the lockfile. Keep the age policy for other dependencies.

## Bundle size policy

`pnpm run check:bundle-size` reports raw and level-9 gzip bytes after a build. The complete
stylesheet, Astro runtime source, React component and hook catalogs, and Elements definition
catalog are informational measurements. They may grow as components are added and do not block
validation. They measure shipped entries, not the bytes every application downloads.

Focused modules and optional controllers retain their enforced raw/gzip budgets. Extracted related
files remain included in their owning measurement. Two minified browser consumer fixtures also
have enforced budgets: selective React ImageComparison (5,500 raw / 2,500 gzip bytes) and granular
Elements VirtualList registration (9,000 raw / 3,500 gzip bytes). React is external in these
fixtures; CSS and application framework code are excluded. These limits allow headroom above the
existing fixtures while catching accidental inclusion of unrelated catalog code.

New components can expand the catalog without raising a global ceiling. Review deliberate growth
in focused modules or consumer fixtures and update their budgets with measured evidence when
needed. Missing measured artifacts and failed consumer builds still fail the check. Release-scoped
checks honor `LUMEN_RELEASE_PACKAGES`; core changes measure all adapters.

## Release Notes

Add a change file when a package consumer can observe the change: new components, changed props,
styling changes, exports, runtime behavior, or package metadata. Skip change files for internal-only
docs, tests, refactors, and CI maintenance.

## Documentation and Guides

Use **Guides** for task-oriented learning content. Keep API reference material under `/docs` and
release history in the changelog.

When adding a guide:

1. Register its title, description, author, publication date, and route in
   `apps/docs/src/data/guides.ts`.
2. Add the page below `apps/docs/src/pages/guides` and reuse that registered metadata in
   `BaseLayout` so article, social, breadcrumb, and RSS metadata stay aligned.
3. Teach one concrete product outcome with working code, important product states, accessibility
   checks, and a clear next step.
4. Add the guide to the documentation search index; the build includes its social image automatically.
5. Run the docs typecheck, tests, lint, and build before opening a pull request.

Astro 7 renders templates with JSX whitespace rules, so a line break between prose and an inline
element such as `<Code>` or `<Link>` loses its space. End that line with `{' '}`.
`pnpm run fix:inline-whitespace` adds it across the docs, the Astro starter, and both template trees,
and their tests fail when one is missing. When a flex or grid gap already spaces the items, record
the line in `scripts/check-inline-whitespace.mjs` instead.

Component reference examples live in `apps/docs/src/examples/<Name>.astro`. Keep data declarations
in the Astro data block so the shared snippet builder can include them in React usage. Use
public `Stack`, `Grid`, `Field`, and `Label` primitives rather than repeating layout and form markup.
For automatic grids, choose `minItemWidth`; the public Grid clamps it to the available width.

The docs tests check catalog coverage, parse generated React examples as JSX, and type-check them
against the public React adapter. These checks do not replace rendered interaction tests. Complex
framework contracts need explicit overrides in `apps/docs/src/lib/snippets.ts`. Elements chart examples
use JSON attributes or public element properties; do not leave Astro expressions in copyable HTML.
Label illustrative data as such.
Verify changed examples at a narrow phone size and desktop, including the playground width controls.

Keep documentation pages focused on one task. Put working previews before long explanations and
keep copyable code next to the preview, using `FrameworkExample` for adapter tabs. Chart directories
link to the canonical component pages; their selection, data, and interpretation guidance lives in
`apps/docs/src/data/chart-guides.ts`. Do not duplicate chart API reference pages.

For a new documentation route, update the relevant navigation and search metadata, then run the
docs build. Social images are derived from the final indexable HTML metadata, so
new routes are included automatically without maintaining a separate route catalog. Use accurate,
specific titles and descriptions in the page layout; those also drive the card and route manifest.
Native component cards reuse the verified native captures. Run
`pnpm --filter @santi020k/lumen-docs run check:og` and `pnpm --filter @santi020k/lumen-docs run audit:seo` after building. `DocsLayout` builds an
accessible section menu from page headings; pass explicit `pageNavigation` entries when sections
need different labels or a stable server-rendered menu. Preserve old deep links with an onward link
or a focused redirect. See [the navigation audit](docs/archive/documentation-navigation-audit.md) for the
current page boundaries and validation coverage.

The docs post-build SEO audit also checks rendered header, sidebar, section, and footer navigation,
links in main content, and every destination in `docs-search.json`. Internal routes must resolve to a built page or static
file; fragments must identify a rendered element. Links inside live component previews are examples,
so they are excluded from site-navigation validation. Run
`pnpm --filter @santi020k/lumen-docs run audit:seo` against the current build when changing navigation
or search data. The same audit checks sitemap coverage and excludes internal/noindex pages.

Keep docs routes without a file extension or trailing slash (except `/`). `pnpm run docs:build`
packages validated Astro output from `dist` into `cloudflare/dist` with the docs
`prepare:cloudflare` script, using flat HTML files so Cloudflare Pages serves canonical URLs
directly. Deploy that artifact. Raw directory output redirects to trailing-slash URLs.

Turbo shares a 3 GB local cache across Git worktrees and evicts entries after seven days.
To share artifacts with CI, use `pnpm exec turbo login` and `pnpm exec turbo link` with the
same Vercel team as CI, or export `TURBO_TEAM` and `TURBO_TOKEN` from your secret manager.
Keep credentials out of Git. CI hashes its runtime and `CI` flag, so local and CI builds may
use different keys. Use `TURBO_CACHE_MAX_SIZE` to adjust local retention for your machine.

Keep browser test sites, Lighthouse reports and the Cloudflare copy out of the docs build
archive. Turbo runs `prepare:docs-assets` even on cache hits to copy tracked screenshots
and launch media from the checkout. Astro copies them itself on a fresh build.
Keep navigation, sitemap, structured data, and RSS links consistent.

Do not publish generic announcements as guides. A guide should leave a developer able to build or
verify something they could not confidently complete before reading it.

<!-- cspell:words fonttools -->

## Docs performance

After building docs, run `pnpm run check:docs-performance` with Playwright Chromium installed
(`pnpm exec playwright install chromium`). The Docs Performance workflow checks the gzip size of
each public page’s HTML and linked Astro stylesheets against route budgets. The smallest v6.1
docs page sets the shared limit. The changelog, large maps and starter pages have individual limits.
See [7.1 page measurements](docs/import-and-icon-performance.md#docs-page-sizes-in-71) for the
routes that exceeded their original limits and the measurements behind the updates.

Mobile Lighthouse covers the homepage, icons, Button documentation, AI guide, five starter
layouts, and a blog post. Each route must meet its v6.1 LCP in milliseconds, rounded up. See
`scripts/lib/docs-performance.mjs` for the measurements. Performance must reach 90, accessibility
and SEO must reach 100, TBT must stay at or below 200 ms, and CLS at or below 0.1. A route that misses only performance,
LCP or TBT must pass two consecutive fresh Lighthouse runs. The first failed confirmation ends
that route. Passing routes run once. Each sample keeps its own report and trace. These lab
checks do not establish field Core Web Vitals. Reports, browser traces, and DevTools logs are generated under
`apps/docs/.astro/lighthouse` and stay out of commits. The Docs Performance workflow uploads them
for diagnosing slow hosted runs without changing the budgets.

Keep the icon catalogs progressive: render 48 previews initially, fetch fingerprinted JSON only
on search or Show more, and retain all names in the server-rendered collapsible fallback. Generate
new catalog URLs from their contents so immutable caching cannot serve stale names after release.
Use responsive widths and accurate `sizes` on homepage screenshots with Astro's image optimizer.

Web fonts are generated from the licensed variable TTF in `apps/docs/public/fonts`; the TTFs also
remain available to the social-image generator. To regenerate WOFF2 subsets, install
`fonttools[woff]==4.60.2` and `brotli==1.2.0` in a temporary Python environment, then run
`python apps/docs/scripts/generate-web-fonts.py`. Commit the generated WOFF2 files and
`apps/docs/src/styles/fonts.css` and `apps/docs/src/data/web-font.ts`. The two disjoint Unicode ranges preserve extended characters
without downloading the extended subset for Latin-only pages. Keep `OFL.txt` alongside the fonts.

## Publishing

The docs read the v7 candidate state from the contract. Approval alone leaves the candidate
out of the latest release slot. After the package-family audit and publication of the stable
GitHub release, add its exact tag to `verifiedTags` in
[`release-state.ts`](apps/docs/src/data/release-state.ts) and review the package directory,
changelog and migration pages together. Check each native registry independently.
The draft also contains the 6.2.0 changelog. Record `v6.2.0` in the same set only after that
release is verified. If it ships first, update `swiftApiBaseline` in the v7 contract to its
Swift tag and review the resulting API differences before freezing v7.

For a local trial of the four web packages, follow the
[consumer staging instructions](docs/migrating-v6-to-v7.md#published-consumer-checks).
Keep local archive results separate from published package evidence.

Prepare every non-initial release in `release/v<semver>` and open its pull request into `main`.

[Quality](https://quality.santi020k.com/releases/) versions, tags and publishes the npm packages.
The `release` section of `quality.yml` lists only what differs from its workspace defaults: after
`quality release version` writes versions and changelogs, `scripts/version-packages.mjs` refreshes
the lockfile, release manifest, Swift and Compose versions, MCP snapshot, native catalogs and plugin
package; before publication, `scripts/prepare-publication.mjs` builds and validates the scope unless
the release workflow already did.

For the initial publication of a major release, approval in that major's contract
(`registry/lumen-<major>-contract.json`) identifies the exact reviewed draft revision. After
recording approval, run the major's `generate:v<major>-migration` command when it has one, and
`pnpm --filter @santi020k/lumen-mcp run generate`.
The revision gate permits only contract status/approval metadata and the generated migration
mirrors to change. Both mirrors must match the approved contract; all migration rules and the rest
of the MCP snapshot must remain identical to the reviewed revision. Commit the approval and mirrors
together, then run `node scripts/check-approved-release-revision.mjs` from the clean committed tree.
The integrity check reads each generated mirror with a bounded 64 MiB subprocess buffer, including
the full MCP snapshot; oversized or unreadable mirrors fail publication. The MCP catalog hash
tracks catalog content and migration rules, excluding publication status and approval metadata.

1. Each user-visible change includes a change file. Run `pnpm run version-packages`
   (`quality release version`) in the selected release branch to prepare package versions and
   changelogs, including any generated `release/next` work. It also refreshes native playground catalogs when core
   changes and synchronizes the portable plugin's exact MCP pin and generated package when MCP
   changes. The plugin's own version follows the shared major; directory publication remains a separate
   decision.
2. For a coordinated major release, fold stabilization notes into the prepared, unpublished
   version. Consume its change files so publishing does not introduce another version bump.
3. Run the canonical validation and release gates, complete the independent pre-push review, and
   resolve every finding. Include migration guidance and a recovery plan in the release pull request.
4. Obtain explicit release approval and merge the authorized `release/v<semver>` pull request after
   required checks and reviews pass. The workflow detects package manifest and release manifest
   changes as well as pending change files, so a prepared release starts publication automatically.
5. GitHub Actions runs `quality release publish`, which publishes the npm packages, waits until npm
   serves them, and creates their immutable tags and GitHub Releases from the merged commit. A rerun
   continues an interrupted publication. Public Apple builds and distribution run on standard GitHub macOS runners; private repositories use Xcode Cloud. Verify provenance, published
   consumers and deployed smoke checks before retiring the release branch.
   A Compose version with a successful publication workflow and verified Maven Central artifacts
   keeps its existing immutable tag and artifacts; an npm-only release does not republish it. Incomplete
   Compose publications retain the source-revision check before recovery dispatch.
   Dispatch Compose recovery from its existing tag on `main`. The initial Compose tag of a major
   release must match that major's approved release commit. Docs may deploy while npm publication is underway; verify
   both the public docs and the published packages before announcing the release.

`quality release pr` creates or updates the `release/next` pull request when pending change files
reach `main`, and does nothing while another `release/*` pull request is open. Integrate that
generated preparation into the selected release branch; its automatic branch does not replace the
reviewed release pull request. Never publish a subsequent release directly from a developer machine.
The release workflow uses the `RELEASE_TOKEN` secret, or the earlier `CHANGESETS_TOKEN`, so checks
start on the release pull request without manual approval.

Every initial major npm release from 2.0.0 onward verifies from the registry that the complete
release-manifest family was published at exactly `X.0.0` before creating the repository release.
Every publication attempt includes this audit, including recovery after partial publication and
retries with no newly published packages.
The audit installs every expected version and verifies its signed provenance against the merged
commit, or the immutable existing version tag during recovery. Missing packages, mismatched versions,
and incorrect source provenance stop release creation. Version-preparation pull requests are not
publication attempts; ordinary releases continue auditing their newly published packages. After an
initial major release, a companion can ship independently. Verify newly published packages
against the commit that published them. Use the immutable major tag for retries of the original release.

Ordinary pull requests run affected builds, type checks, lint, and tests. Release pull requests run
those four tasks for the full workspace. Both retain the platform and integration gates selected
from their changed paths. Release pull requests also resolve the exact package set that
`quality release status` plans for release builds and publish dry-runs. The publication run
resolves that scope from pending change files or unpublished local versions and
retains package-family, native, and MCP release gates only when that scope requires them.

Persisted Turbo task hashes include `QUALITY_TASK_RUNTIME`, captured after setup
from the actual Node and pnpm versions, platform, and architecture. This prevents
a broad cache restore from reusing outputs after a runtime patch changes, even
when the declared Node selector remains unchanged. Local runs without that
variable use a separate task identity.

### Plugin distributions

Prepare the Codex, Claude and Figma candidates together after building workspace dependencies
and refreshing the MCP snapshot and generated plugin files. Run `pnpm run package:plugin-release`
from the repository root. It checks release metadata, rebuilds the Figma exporter and writes a
fresh directory under `dist/plugins/`. It makes no submissions. From the printed directory run
`shasum -a 256 -c SHA256SUMS`. Keep the directory with its `candidate.json`, which records the
source revision, working tree status, package versions, contract status and local catalog hash.
Use dirty or draft builds only for review. Recreate the candidates from the approved merged
revision before distribution.

1. Before requesting approval, verify the three new library keys following the
   [Figma source instructions](apps/figma-plugin/library-v7/README.md). Only the library owner
   should run the one-time installer under `maintainers/`. Keep it out of every submission.
   Record the observed keys, update the exporter mappings and rerun the Figma candidate workflow.
2. Follow the [major release gates](#publishing). After **Release** publishes the pinned npm
   artifacts, verify **Deploy MCP** completed and the live catalog matches the published MCP
   snapshot. For an independent patch the published snapshot can predate the umbrella release.
3. For [Codex](docs/openai-plugin-submission.md), run the opt-in agent checks with authorization.
   Submit only `lumen-ui-<version>-codex.zip` after hosted verification. For
   [Claude Code](docs/claude-code-plugin.md), use `lumen-ui-<version>-claude.zip` for fresh
   install and upgrade checks. Validate `claude-directory/` separately with
   `claude plugin validate claude-directory --strict --profile directory`. Confirm
   **Sync Claude plugin** delivered the released tag before checking directory review.
4. Confirm exact npm, Maven Central and Swift mirror availability for the Figma targets. Compare
   `figma/release.json` with the approved **Figma plugin candidate** artifact, including its
   revision, registered ID and runtime hashes. Use that Actions artifact for the
   [Desktop walkthrough and Community submission](apps/figma-plugin/README.md#figma-community-publication)
   with the copy and images in `figma-community/`.
5. Record the source revision, checksums, workflow URLs, Desktop results and each directory's
   approval and public install evidence in the release PR. Keep the previous working packages
   available while a correction is reviewed. Never move a published tag.

### Shared major versions

Every published Lumen package and every Lumen app listed below shares the major version of the
umbrella package, `@santi020k/lumen` in `packages/lumen`. A major release publishes every member
at exactly `X.0.0`. For minor and patch releases, version each changed package from its own last
release. Include dependents when their published dependency ranges must change. For example,
a minor feature in `lumen` and a patch in `lumen-mcp` can move from 6.1.0 to 6.2.0 and 6.1.1
respectively while an unchanged `lumen-tokens` stays at 6.0.0.

The shared major applies to the following members.

- every `packages/*/package.json` named `@santi020k/lumen*` or `@santi020k/eslint-plugin-lumen` that isn't `"private": true`;
- the Compose and Wear Maven artifacts, versioned by `lumenComposeVersion` in
  `packages/compose/gradle.properties`;
- the `lumen-dioxus` crate, versioned in the `[package]` table of `packages/dioxus/Cargo.toml`;
- the `lumen-gpui-fonts` crate, versioned in the `[package]` table of
  `packages/gpui-fonts/Cargo.toml`;
- the `lumen-gpui-theme` crate, versioned in the `[package]` table of
  `packages/gpui-theme/Cargo.toml`;
- the `lumen-gpui` crate, versioned in the `[package]` table of `packages/gpui/Cargo.toml`;
- the `lumen-gpui-ce` crate, versioned in the `[package]` table of `packages/gpui-ce/Cargo.toml`;
- the Swift package, pinned in `packages/swift/release.json`. A new Swift release uses the
  repository's `v<version>` tag. Keep the prior published tag when Swift is unchanged. The
  generated manifest exposes the pin as `release.swift.tag`;
- the Lumen for Figma plugin, versioned in `apps/figma-plugin/package.json`;
- the Lumen UI Claude and Codex plugin, versioned in `plugins/lumen-ui/plugin.json`;
- the iOS and macOS playground in `apps/playground-apple/release.json` and the Android playground
  in `apps/playground-android/release.json`. Each store workflow uses the version from its own source.

The apps joined at 6.0.0, after the Lumen 6.0.0 release; their earlier 1.x versions predate the
policy. Other private packages and apps, such as the docs app, the Expo Go React Native playground, `@santi020k/lumen-templates` and the ArkUI
pilot, are outside the policy. A private pilot joins at the current major when it first publishes.

The release tooling enforces this policy.

- `pnpm run check:package-majors` fails when a member's major differs from the umbrella's, or when
  pending change files give only part of the npm family a `major` bump. Every pull request CI run,
  `validate:repo`, the release canary and the release workflow run it.
- Keep `fixed` and `linked` out of the `release` section of `quality.yml` so Quality applies each
  package's own bump even when several ship together.
- `scripts/check-published-package-family.mjs` verifies that every initial `X.0.0` release
  published the whole npm family at exactly that version.

For a major release:

1. Add a `major` change file entry for every npm member. A package with no breaking change still takes the
   major; its changelog entry says it is version-aligned with no API changes.
2. In the same change as `pnpm run version-packages`, bump `lumenComposeVersion` and the `version` of the
   Dioxus and all four GPUI crates to `X.0.0` by hand. Bump them first, because
   `version-packages` regenerates the release manifest from those files. Then run
   `pnpm run sync:compose-version`, `node scripts/sync-dioxus-version.mjs`, and
   `node scripts/sync-gpui-version.mjs`.
3. Set `packages/swift/release.json` to `X.0.0` before version preparation. `version-packages`
   regenerates the release manifest and runs `sync:swift-version`.
4. In the same change, move the apps to `X.0.0` by hand: `apps/figma-plugin/package.json`,
   `plugins/lumen-ui/plugin.json` (then run `pnpm run generate:plugin-package`), and the store
   playground apps' `apps/playground-android/release.json`, `apps/playground-apple/release.json`
   and every `MARKETING_VERSION` in
   `apps/playground-apple/project.yml` (then run `xcodegen generate` in `apps/playground-apple`;
   `node scripts/check-playground-apple-release.mjs` checks them). Merging an Apple `release.json` change
   into `main` starts App Store delivery for iOS, which requires a current approved contract.
   The [plugin distributions](#plugin-distributions) follow the approved release and hosted catalog checks.

### Growing theme types in minor releases

Adding a named theme, or a new value for a theme field such as elevation, control shape, density or
font, is a minor change. Every public type that lists those values must allow it:

- Rust enums carry `#[non_exhaustive]`, and lists of presets or fonts are slices rather than
  fixed-length arrays.
- The Swift, Compose and React Native package READMEs tell consumers that these enums and unions can
  grow, and how to keep their switches compiling.

A new public enum or union of theme values follows the same rule. Removing or renaming a value is
still a major change.

### Component size comparisons

After committing component changes, run `pnpm run generate:component-sizes` with the
`v7.1.0` tag available locally. The generator reads committed sources at HEAD and
the tag, using the same installed dependencies and esbuild for both. Review and
commit the snapshot for the quality dashboard in the parity docs. Each React
measurement includes dependencies bundled with one named export, excluding React
and React DOM. CSS measurements omit the shared foundation. Components can share
code, so adding their sizes can overestimate a page's cost.
