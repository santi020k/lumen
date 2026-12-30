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
    pnpm --filter @santi020k/lumen-dots-site run build
    pnpm run check:dots-performance
    ;;
  *) echo "Expected docs or dots." >&2; exit 2 ;;
esac
