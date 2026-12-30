#!/usr/bin/env bash
set -euo pipefail

# Mobile performance audits of the built sites. The push hook runs each mode as its own
# retryable step after the deployment preparation, which always rebuilds the docs output.
case "$*" in
  docs)
    # Reads apps/docs/cloudflare/dist from the deployment preparation step.
    pnpm run check:docs-performance
    ;;
  dots)
    # Restore the Dots build from the workspace step when its inputs still match.
    pnpm exec turbo run build --filter=@santi020k/lumen-dots-site
    pnpm run check:dots-performance
    ;;
  *) echo "Expected docs or dots." >&2; exit 2 ;;
esac
