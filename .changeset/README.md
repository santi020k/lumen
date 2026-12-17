# Change files

Each Markdown file in this directory describes one change that package consumers can observe.
Quality reads them to choose versions, write changelogs and prepare the release pull request.

```bash
pnpm changeset                  # runs quality release add
quality release status          # shows the versions the pending files produce
```

Name public packages only. Private apps and fixtures are not released, and Quality rejects a file
that names one. See [Publishing](../CONTRIBUTING.md#publishing) for the release flow.
