# Continuous validation

`.github/workflows/continuous-validation.yml` runs against the open release branch, so release and
CI contract problems surface early and flaky checks are recorded. It's read-only and independent: no
other workflow, required check, release approval or tag depends on it. It doesn't replace
`pnpm run validate` or CI.

## When it runs

| Trigger                      | Scope                                 | Attempts |
| ---------------------------- | ------------------------------------- | -------- |
| Push to `release/vX.Y.Z`     | Affected contracts and mobile budgets | 1        |
| Nightly, 03:17 UTC           | Full graph                            | 2        |
| Manual (`workflow_dispatch`) | Full graph                            | 2        |

A release branch is named `release/vX.Y.Z`. The push filter matches `release/v*`, and the first
step skips other names, such as `release/v7-notes`. Push runs on different release branches queue
separately.

Nightly runs and manual runs without a `branch` input check out the open release branch, whatever
ref started them. When several are open, the run takes the highest version in numeric order and
warns. When none is open, it ends successfully with a notice. A manual run can name a release
branch instead. The name must match `release/vX.Y.Z`, and a branch that no longer exists ends the
run with a notice.

A push run asks the GitHub API for the newest successful push run of this workflow on the branch. That
commit becomes the base only when it is an ancestor of the pushed commit. The run validates both
contract suites when there's no earlier run, the API fails, history was rewritten, or the commit already passed.
Push runs make one attempt. Running jobs finish. When GitHub replaces a pending push run, the next run's base still covers
the skipped commits.

## What it checks

[`quality-validation.json`](../quality-validation.json) is a Quality impact graph run by
`quality release validate` with the same `.quality-version` pin as hooks and CI. GitHub enables
schedules and manual dispatch once this workflow exists on the default branch.

| Node                     | Command                                                                                      | Inputs                                                                                                    |
| ------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `release-contract-tests` | `node --test` on the release contract, workflow, revision, manifest, scope and version tests | `scripts/`, `.github/`, `.changeset/`, `registry/`, `packages/`, `apps/`, Quality configuration           |
| `ci-contract-tests`      | `node --test` on the pilot, workflow scope, path, CI reuse and affected-file tests           | `scripts/`, `.github/`, Quality configuration, `quality-readiness.json`, `turbo.json`                     |
| `docs-build`             | `pnpm run docs:build`                                                                        | Docs app, Dots redirect, Astro starter, workspace dependencies, native previews, performance scripts      |
| `docs-performance`       | `pnpm run check:docs-performance` (mobile Lighthouse budgets)                                | Follows `docs-build`                                                                                      |
| `dots-build`             | `pnpm exec turbo run build --filter=@santi020k/lumen-dots-site`                              | Dots and Docs apps, `packages/dots`, `packages/astro`, `packages/core`, Lumen styles, performance scripts |
| `dots-performance`       | `pnpm run check:dots-performance` (mobile Lighthouse budgets)                                | Follows `dots-build`                                                                                      |

Node tests use `scripts/quality-test-reporter.mjs`, and the Lighthouse check writes result records.
Changing the graph, the workflow, the reporter, `.quality-version`, `package.json` or the lockfile
selects every node.

On a release push, the workflow checks for a Docs Performance pull request run in this repository
on the same branch and commit. If the job is queued, running, passed or failed, the PR owns mobile
feedback. Otherwise continuous validation includes the affected sites, even before the PR opens.
A failed API lookup keeps the performance nodes. Nightly and manual runs repeat the complete graph
twice, including fresh builds and all mobile budgets for both sites.

## Fast mobile diagnosis

On the v7.2 release candidate, Lighthouse 13.9.1 reported a `benchmarkIndex` near 2500 on the
GitHub runner and 4534 on the local Mac. The Button guide measured 8 ms of blocking time locally
and 235–303 ms on GitHub. Use this command to check the most frequent problem routes before a push.

```bash
pnpm run diagnose:mobile-performance --build
```

It audits the Button guide, the Astro starter and the Dots home page in cold Chrome profiles. A
first performance-only probe reads the local `benchmarkIndex` and scales Lighthouse's 4x CPU slowdown
to a 2500 target, so 4534 becomes 7.25x. The slowdown never drops below 4x. Each sample prints measured values against targets, names the longest tasks and
heaviest scripts after a blocking-time miss, and ends with the command that repeats one route.
Omit `--build` to diagnose existing build outputs after checking that they are current.

| Option                 | Effect                                                        |
| ---------------------- | ------------------------------------------------------------- |
| `--site=docs\|dots`    | Audit one site                                                |
| `--build`              | Build the selected sites first                                |
| `--target-benchmark=N` | Calibrate to another runner score, such as a recent CI report |
| `--cpu-slowdown=N`     | Use a fixed slowdown from 4 to 20 instead of calibrating      |
| `--standard`           | Keep the standard 4x slowdown on the selected routes          |

The audit script accepts the same profile directly, for one or more known routes.

```bash
node scripts/check-docs-performance.mjs --route=/docs/components/button --calibrate
node scripts/check-docs-performance.mjs --dots --route=/studio --cpu-slowdown=7.25
```

The diagnosis is local feedback only. It writes reports to `.astro/lighthouse/diagnostic/`, which CI
never uploads. `check:docs-performance` and `check:dots-performance` without arguments still audit
every route at the standard profile, and they run unchanged in CI, before a push and in the nightly
graph. A failing required audit prints the same per-metric details and both rerun commands, the
standard one and the calibrated one.

On GitHub, `TURBO_FORCE` makes each attempt rebuild both selected sites.

## Results

The workflow tries to write a job summary and upload the
`continuous-validation-<run>-<attempt>` artifact for 30 days. It contains `validate.json`,
`history.json`, `flaky.json` and the latest available Lighthouse reports when produced, under
`lighthouse/docs/` and `lighthouse/dots/`. `quality ci flaky` analyzes the history after
every run that wrote one, even when validation failed. The job fails when any attempt fails.

## Limitations

- Linux only, on a single Node 22 line. Native platforms, visual baselines, lint, typecheck and
  package tests are out of scope.
- The flaky analysis covers one run's attempts. History isn't carried between runs, and incremental push runs make
  one attempt, so they find failures but not flakiness.
- Lighthouse scores on shared runners vary. A budget miss on one attempt is a signal to compare with the
  nightly repeats, not proof of a regression.
- Calibration approximates the runner’s CPU speed. Memory, disk and scheduling still differ,
  so a local diagnostic pass doesn't guarantee a CI pass.
- Push runs select nodes from changed files only. Unknown inputs trigger a full plan. Runner image
  changes alone do not trigger a push run.
- Nightly runs validate one release branch. A second open branch gets push runs, but no nightly
  repeats until it is the newest.
- `scripts/quality-pilots.test.mjs` replays the branch selection with a mock GitHub CLI. Run it
  with `pnpm run test:release-workflows`.

Exact-revision readiness for release pull requests is a separate report. See
[release readiness](release-readiness.md).

## Measure mobile interactions

An opt-in local probe compares mobile interaction performance on the built Dots home and Button
guide. It serves only the local builds, blocks every other origin and never runs in CI. Build both
sites first, measure before a change, then measure after it against the saved report.

```sh
node scripts/measure-mobile-interactions.mjs --output=before.json
node scripts/measure-mobile-interactions.mjs --baseline=before.json --output=after.json
```

Each run loads a fresh 390 × 844 touch page in Chromium at 4x CPU slowdown. It reports the opening
frame intervals and touch scroll intervals (p50, p95, max, frames over 50 ms), the time from a
tap to an estimated next paint, and the change in JS heap bytes, DOM nodes and listeners after
garbage collection across repeated taps. Memory reads as unavailable with its reason when Chromium can't
sample it. Results are medians of three runs. A comparison warns when the two profiles differ.

The probe fails when a build is missing, a page or tap fails, or a run collects too few samples.
It has no timing budget. Use `--fixture`, `--runs`, `--cycles`, `--cpu-slowdown` and `--json` to
narrow or repeat a measurement, and `--help` for the limits. Run its tests with
`node --test scripts/mobile-interactions.test.mjs`.

## Measure release time

For an incremental local push, select a completed run from `quality ci history --hook pre-push`
in the checkout that ran it. This mode reads only the retained hook report. It checks whether
the push passed in under ten minutes, even when the report predates revision tracking.

```bash
pnpm run report:release-timing --local --push "$push_id"
```

Look for the three slowest timed steps and any failed steps in the pre-push report.
For a grouped step, use the schedule summary to find the individual command that failed
or held up other work. Parallel checks overlap, so use the hook duration for elapsed time.
Keep the first failed run ID alongside the successful retry to see how much time recovery took.

From the checkout that ran the checks, use the validation start printed by `pnpm run validate`,
the run ID from `quality ci history --hook pre-push` and the numeric IDs from GitHub Actions.
Select every CI run for the pushed commit and every publication run for its release, including
any separate package workflows. Repeat `--ci` and `--publish` as needed.

```sh
pnpm run report:release-timing --validation "$start" --push "$push_id" \
  --ci "$ci_id" --ci "$apple_id" --publish "$release_id"
pnpm run report:release-timing --retry --push "$retry_id" --ci "$retry_ci_id"
```

The release target is strictly under two hours. A retry runs from pre-push through CI and
must take less than 15 minutes. Include `--validation` on a retry that needed fresh validation.
Elapsed time includes queueing and gaps between phases. Overlapping workflows count once.
Add `--json` for the individual timings. A failed, pending or incomplete report cannot meet
the target. A Release run that only opened a pull request does not establish publication.

The report reads local records and uses `gh api` to inspect only the selected runs. It cannot
discover omitted workflows or identify the commit for older hook records without a revision.
Check the selected IDs against the push and release before interpreting the result. The last
20 successful clean validations keep their commit, start and duration in the worktree's Git
directory under `lumen/validation-times/`. These records have no effect on approvals or reuse.
