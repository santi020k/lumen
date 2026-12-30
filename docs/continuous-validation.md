# Continuous validation

`.github/workflows/continuous-validation.yml` runs against the open release branch, so release and
CI contract problems surface early and flaky checks are recorded. It's read-only and independent: no
other workflow, required check, release approval or tag depends on it. It doesn't replace
`pnpm run validate` or CI.

## When it runs

| Trigger                      | Scope                                  | Attempts |
| ---------------------------- | -------------------------------------- | -------- |
| Push to `release/vX.Y.Z`     | Affected release and CI contract tests | 1        |
| Nightly, 03:17 UTC           | Full graph                             | 2        |
| Manual (`workflow_dispatch`) | Full graph                             | 2        |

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

| Node                     | Command                                                                                      | Inputs                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `release-contract-tests` | `node --test` on the release contract, workflow, revision, manifest, scope and version tests | `scripts/`, `.github/`, `.changeset/`, `registry/`, `packages/`, `apps/`, Quality configuration |
| `ci-contract-tests`      | `node --test` on the pilot, workflow scope, path, CI reuse and affected-file tests           | `scripts/`, `.github/`, Quality configuration, `quality-readiness.json`, `turbo.json`           |
| `docs-build`             | `pnpm run docs:build`                                                                        | Docs app, Astro starter, `packages/astro`, `packages/core`, Lumen styles, performance scripts   |
| `docs-performance`       | `pnpm run check:docs-performance` (mobile Lighthouse budgets)                                | Follows `docs-build`                                                                            |

Node tests use `scripts/quality-test-reporter.mjs`, and the Lighthouse check writes result records.
Changing the graph, the workflow, the reporter, `.quality-version`, `package.json` or the lockfile
selects every node.

Push runs leave the docs build and Lighthouse budgets to the Docs Performance PR workflow.
Nightly and manual runs include both docs nodes and repeat the whole graph twice.

Commands run fresh. `TURBO_FORCE` skips task cache hits and the remote cache isn't configured, so a
repeated attempt rebuilds the docs.

## Results

The workflow tries to write a job summary and upload the
`continuous-validation-<run>-<attempt>` artifact for 30 days. It contains `validate.json`,
`history.json`, `flaky.json` and the latest available Lighthouse reports when produced. `quality ci flaky` analyzes the history after
every run that wrote one, even when validation failed. The job fails when any attempt fails.

## Limitations

- Linux only, on a single Node 22 line. Native platforms, visual baselines, lint, typecheck and
  package tests are out of scope.
- The flaky analysis covers one run's attempts. History isn't carried between runs, and incremental push runs make
  one attempt, so they find failures but not flakiness.
- Lighthouse scores on shared runners vary. A budget miss on one attempt is a signal to compare with the
  nightly repeats, not proof of a regression.
- Push runs select nodes from changed files only. Unknown inputs trigger a full plan. Runner image
  changes alone do not trigger a push run.
- Nightly runs validate one release branch. A second open branch gets push runs, but no nightly
  repeats until it is the newest.
- `scripts/quality-pilots.test.mjs` replays the branch selection with a mock GitHub CLI. Run it
  with `pnpm run test:release-workflows`.

Exact-revision readiness for release pull requests is a separate report. See
[release readiness](release-readiness.md).
