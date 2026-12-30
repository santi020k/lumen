#!/usr/bin/env bash
set -euo pipefail

# Mobile performance audits of the built sites. The push hook runs each mode as its own
# retryable step right after the deployment preparation, which always rebuilds the docs output,
# and before the Swift, motion, visual and device checks.
#
# Each mode first audits the routes that miss hosted budgets most often with a CPU slowdown
# calibrated to a GitHub runner. A miss there fails the mode within minutes, before the full
# audit. A pass still runs the full audit at Lighthouse's standard profile, which stays required.
calibrated() {
  local site=$1
  if node scripts/diagnose-mobile-performance.mjs "--site=$site"; then return; fi
  {
    echo "The calibrated $site diagnostic missed a budget that hosted Docs Performance runs often miss."
    echo "The standard $site audit did not run. Fix the route, then retry the push."
    echo "Rerun the diagnostic: node scripts/diagnose-mobile-performance.mjs --site=$site"
    echo "Rerun this check: bash scripts/pre-push-performance.sh $site"
  } >&2
  exit 1
}

case "$*" in
  docs)
    # Reads apps/docs/cloudflare/dist from the deployment preparation step.
    calibrated docs
    pnpm run check:docs-performance
    ;;
  dots)
    # The workspace step already built the Dots site. Turbo restores that output while its inputs
    # and environment match, and rebuilds it otherwise.
    pnpm exec turbo run build --filter=@santi020k/lumen-dots-site
    calibrated dots
    pnpm run check:dots-performance
    ;;
  *) echo "Expected docs or dots." >&2; exit 2 ;;
esac
