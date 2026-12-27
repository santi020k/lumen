# Continuous validation

The continuous validation pilot runs `.github/workflows/continuous-validation.yml` against
`release/v7.2.0`, so release and CI contract problems surface early and flaky checks are recorded.
It's read-only and independent: no other workflow, required check, release approval or tag depends on
it. It doesn't replace `pnpm run validate` or CI.

## When it runs

| Trigger                      | Scope                                             | Attempts |
| ---------------------------- | ------------------------------------------------- | -------- |
| Push to `release/v7.2.0`     | Nodes affected since the last successful push run | 1        |
| Nightly, 03:17 UTC           | Full graph                                        | 2        |
| Manual (`workflow_dispatch`) | Full graph                                        | 2        |

Nightly and manual runs always check out `release/v7.2.0`, whatever ref started them. If the branch
no longer exists, the run ends successfully with a notice.

A push run asks the GitHub API for the newest successful push run of this workflow on the branch. That
commit becomes the base only when it is an ancestor of the pushed commit. The run validates the full
graph when there's no earlier run, the API fails, history was rewritten, or the commit already passed.
Full push runs repeat twice. Running jobs finish. When GitHub replaces a pending push run, the next run's base still covers
the skipped commits.

## What it checks

[`quality-validation.json`](../quality-validation.json) is a Quality impact graph run by
`quality release validate` from Quality 4.7.0. Only this workflow installs 4.7.0; everything else still
uses `.quality-version`. Hosted runs require the published Quality 4.7.0 binary. GitHub enables
schedules and manual dispatch once this workflow exists on the default branch.

| Node                     | Command                                                                                      | Inputs                                                                                          |
| ------------------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- |
| `release-contract-tests` | `node --test` on the release contract, workflow, revision, manifest, scope and version tests | `scripts/`, `.github/`, `.changeset/`, `registry/`, `packages/`, `apps/`, Quality configuration |
| `ci-contract-tests`      | `node --test` on the workflow scope, path classification, CI reuse and affected-file tests   | `scripts/`, `.github/`, Quality configuration, `turbo.json`                                     |
| `docs-build`             | `pnpm run docs:build`                                                                        | Docs app, Astro starter, `packages/astro`, `packages/core`, Lumen styles, performance scripts   |
| `docs-performance`       | `pnpm run check:docs-performance` (mobile Lighthouse budgets)                                | Follows `docs-build`                                                                            |

Node tests use `scripts/quality-test-reporter.mjs`, and the Lighthouse check writes result records.
Changing the graph, the workflow, the reporter, `.quality-version`, `package.json` or the lockfile
selects every node.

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
- The release branch is hard-coded. Point `RELEASE_BRANCH`, the push filter and this page at the next
  release branch when it opens.
