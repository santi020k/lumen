# Lumen 7.2 readiness pilot

Use a Quality build that includes the readiness commands. The repository still pins 4.5.1 for
its normal hooks. From the repository root, select the newer executable for this session.

```sh
QUALITY=/path/to/quality
"$QUALITY" ci parity
"$QUALITY" release doctor --pr NUMBER
"$QUALITY" ci diagnose --pr NUMBER --format json
node scripts/pilot-release-readiness.mjs "$QUALITY"
```

Replace NUMBER with the release PR number. The GitHub CLI needs read access to the PR and Actions.
The pilot script uses synthetic reports for the current commit and never contacts GitHub. It
replays the Watch and Lighthouse failure pattern from 7.1, then checks that a stale or incomplete
report cannot pass. Its simulated successes do not qualify the release.

## Coverage

The four policies in `quality-readiness.json` cover the main CI gate, full Apple qualification,
mobile Lighthouse budgets and release contract preflight. The main gate checks the jobs selected
by incremental CI, including intentional skips. The Apple jobs need a non-draft release PR.
Docs Performance and release canaries use path filters. If a workflow never ran, the pilot
reports missing evidence. Review that gap before relying on a result.

For a Watch failure, use `bash scripts/pre-push-apple.sh watch` on macOS to create a disposable
simulator. The Swift and Apple qualification checks depend on that result. For mobile budgets,
run `pnpm run docs:build` followed by `pnpm run check:docs-performance`. The broader
`pnpm run validate:repo` includes the release contract checks.

The four-hour evidence limit applies to the exact commit. Compare local Node, pnpm, Java and
Xcode versions against the declared pins with `ci parity`. Keep the pins and job names aligned
when editing workflows. All existing release approvals, push checks and publication rules still apply.
