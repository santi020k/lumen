# Release readiness

Release readiness asks one question: does every workflow in
[`quality-readiness.json`](../quality-readiness.json) have recent, successful evidence for the
exact head commit of the release pull request? The answer comes from the Quality CLI that
`.quality-version` pins. It is advisory. Release approvals, required checks, push checks and
publication rules stay as they are.

## Automatic reports

`.github/workflows/release-readiness.yml` runs `quality release doctor` whenever CI, Apple native
checks, Docs Performance or Release candidate canaries finishes for a pull request. It reports
only when all of these hold:

- the run came from a `pull_request` event and was not cancelled;
- the head branch starts with `release/` and lives in this repository, not a fork;
- the pull request is open and targets the default branch;
- the pull request head is still the commit the finished run tested.

When the branch has moved on, the report is skipped: the run for the new head triggers its own
report. A newer report for the same commit cancels a pending one. Reports need no workspace install.

When the doctor fails, the workflow also runs `quality ci diagnose`. The job summary shows the pull
request, revision, draft state and both JSON reports. For a failed CI lane, the summary includes
a local command from [the retry list](../scripts/ci-retries.json). The
`release-readiness-<pr>-<sha>-<attempt>` artifact keeps them for 14 days. An automatic report
succeeds even when the PR is not ready: the first workflow to finish always arrives before the
others. Read **Ready** in the newest summary for the head commit.

### Safety

- The token is read-only: `contents`, `actions` and `pull-requests`. No secrets are used.
- The workflow never checks out pull request code. Its sparse checkout includes only `.quality-version`,
  `quality-readiness.json` and `scripts/ci-retries.json`. It uses the default branch for
  `workflow_run`, or the ref a maintainer dispatches from. Policy changes in a release PR take
  effect on the default branch after the merge. Use a manual run from the release branch to check them earlier.
- Event values reach the shell only through environment variables. Manual input must be a PR number.
- No workflow, required check, approval or tag depends on the report.

GitHub only runs `workflow_run` workflows from the default branch. Automatic reports therefore start
once this workflow is merged there. Until then, use the local commands below.

## Manual reports

Run **Release readiness** from the Actions tab with the release PR number. A manual run fails when
the PR is not ready, so it can serve as an explicit readiness question before approval.

Locally, from the repository root:

```sh
quality ci parity
quality release doctor --pr NUMBER
quality ci diagnose --pr NUMBER --format json
node scripts/pilot-release-readiness.mjs quality
```

Replace NUMBER with the release PR number. The GitHub CLI needs read access to the PR and Actions.
The fixture script uses synthetic reports for the current commit and never contacts GitHub. It
replays the Watch and Lighthouse failure pattern from 7.1, then checks that a stale or incomplete
report cannot pass. Its simulated successes do not qualify the release.

## Coverage

The four policies in `quality-readiness.json` cover the main CI gate, full Apple qualification,
mobile Lighthouse budgets and release contract preflight. The main gate checks the jobs selected
by incremental CI, including intentional skips. Full Apple qualification requires every Apple
surface. Its jobs need a non-draft release PR, so a draft shows Apple evidence as missing until it
is marked ready. Docs Performance and release canaries use path filters. If a workflow never ran,
the report shows missing evidence. Review that gap before relying on a result.

On macOS, run `export DEVELOPER_DIR="$(node scripts/apple-toolchain.mjs developer-dir)"`
before checking parity to use the same stable Xcode as the hook. A command for a single
failed check can help isolate the cause before the next full push.

| Failed job            | Local reproduction                                                                                 |
| --------------------- | -------------------------------------------------------------------------------------------------- |
| Apple Watch           | `bash scripts/pre-push-apple.sh watch`                                                             |
| Apple capture group 2 | `bash scripts/pre-push-apple.sh capture-group 2` on macOS, substituting the failed group number    |
| Browser motion        | `bash scripts/pre-push-web.sh motion` after the workspace build and browser installation           |
| Docs mobile budgets   | `pnpm run docs:build && pnpm run check:docs-performance`                                           |
| Dots mobile budgets   | `pnpm exec turbo run build --filter=@santi020k/lumen-dots-site && pnpm run check:dots-performance` |

The browser matrix runs coverage separately from motion. For example, after preparing the
workspace, use `bash scripts/pre-push-web.sh coverage` for coverage or
`bash scripts/pre-push-web.sh interactions-2` for the second interaction shard.
On GitHub, use **Re-run failed jobs** to retry the same revision. After a fix, the incremental
planner checks which successful lanes have unchanged inputs. Use `ci:full` for a fresh run.

The release doctor always uses the four policies in `quality-readiness.json`. Quality 5.1
treats every listed job as required, so the workflow looks up conditional job commands for
the summary separately. With Quality 5.4, the workflow also adds those lanes to a temporary
diagnosis policy with `"required": false`. This lets Quality trace a blocked aggregate to the
failed lane. The aggregate remains required and checks every selected result.

The broader `pnpm run validate:repo` includes the release contract checks.

The four-hour evidence limit applies to the exact commit. Compare local Node, pnpm, Java and
Xcode versions against the declared pins with `ci parity`.

## Maintenance

- Keep the `workflow_run` list in `release-readiness.yml` equal to the workflow names in
  `quality-readiness.json`, and keep policy job names aligned with the workflows.
- `scripts/quality-pilots.test.mjs` checks both, the read-only permissions and the PR filtering.
  It runs in `pnpm run test:release-workflows` and in continuous validation.
- Nothing in these files names a release version, so a new release branch needs no edits.
