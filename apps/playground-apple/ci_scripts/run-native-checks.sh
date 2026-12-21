#!/bin/zsh

# cspell:words endgroup

set -euo pipefail

mode="${1:-}"
apple_root="${0:A:h:h}"
repository_root="${CI_PRIMARY_REPOSITORY_PATH:-${apple_root:h:h}}"

if [[ ! -f "$repository_root/pnpm-lock.yaml" ]]; then
    print -u2 "Could not locate the Lumen repository at $repository_root"
    exit 1
fi

if [[ "${LUMEN_NATIVE_SETUP_READY:-}" != "1" ]]; then
    if ! command -v node >/dev/null 2>&1; then
        brew install node@22
        export PATH="$(brew --prefix node@22)/bin:$PATH"
    fi
    corepack_command="$(command -v corepack || true)"
    if [[ -z "$corepack_command" ]]; then
        corepack_root="${TMPDIR:-/tmp}/lumen-corepack-${CI_BUILD_NUMBER:-local}"
        mkdir -p "$corepack_root"
        npm install --prefix "$corepack_root" corepack@0.37.0
        corepack_command="$corepack_root/node_modules/.bin/corepack"
    fi
    corepack_bin="${TMPDIR:-/tmp}/lumen-corepack-bin-${CI_BUILD_NUMBER:-local}"
    mkdir -p "$corepack_bin"
    "$corepack_command" enable --install-directory "$corepack_bin"
    export PATH="$corepack_bin:$PATH"
    pnpm() { "$corepack_command" pnpm "$@"; }
    cd "$repository_root"
    pnpm install --frozen-lockfile
fi
cd "$repository_root"
[[ "$(pnpm --version)" == "$(node -p "JSON.parse(require('fs').readFileSync('package.json')).packageManager.split('@')[1]")" ]]

if [[ "$mode" == "pull-request" ]]; then
    for check in swift react-native captures visual framework-visual; do
        LUMEN_NATIVE_SETUP_READY=1 "$0" "$check"
    done
    exit 0
fi

timed() {
    local label="$1"
    shift
    local started=$SECONDS
    print "::group::$label"
    "$@"
    print "$label completed in $(( SECONDS - started )) seconds"
    print "::endgroup::"
}

case "$mode" in
    swift)
        LUMEN_NATIVE_SETUP_READY=1 "$0" swift-package
        LUMEN_NATIVE_SETUP_READY=1 "$0" watch
        ;;
    swift-package)
        swift_compatibility_baseline="$(node scripts/check-swift-source-compatibility.mjs --print-baseline)"
        if ! git rev-parse --verify --quiet "${swift_compatibility_baseline}^{commit}" >/dev/null; then
            git fetch --no-tags --depth=1 origin \
                "+refs/tags/${swift_compatibility_baseline}:refs/tags/${swift_compatibility_baseline}"
        fi

        pnpm run test:playground-apple-release
        pnpm run check:swift-assets
        pnpm run check:swift-version
        pnpm run test:swift-version
        timed "swift test" swift test
        timed "pnpm run check:swift-source-compatibility" pnpm run check:swift-source-compatibility
        timed "swift build --package-path apps/playground-apple" swift build --package-path apps/playground-apple
        timed "Clean Swift consumer and API baselines" pnpm run check:swift-package-candidate --check-api-baseline
        ;;
    watch)
        timed "Apple Watch companion UI tests" apps/playground-apple/scripts/test-watch-playground.sh
        ;;
    react-native)
        pnpm run check:react-native-native-package:ios
        ;;
    captures)
        CI_XCODE_CLOUD=1 apps/playground-apple/scripts/capture-component-screenshots.sh
        pnpm --filter @santi020k/lumen-docs exec node --experimental-strip-types \
            scripts/sync-native-component-captures.mjs \
            --compare --platform=apple --source=default --tolerance=0.12
        ;;
    visual|framework-visual)
        if [[ "${LUMEN_PLAYWRIGHT_READY:-}" != "1" ]]; then
            pnpm exec playwright install chromium
        fi
        if [[ "$mode" == "framework-visual" ]]; then
            pnpm --filter '@santi020k/lumen-react^...' run build
        fi
        pnpm run "test:$mode"
        ;;
    published)
        react_native_version="${2:-}"
        swift_version="${3:-}"
        expected_revision="${4:-}"

        if [[ -z "$react_native_version" || -z "$swift_version" || -z "$expected_revision" ]]; then
            print -u2 "Published checks require React Native version, Swift version, and revision."
            exit 1
        fi

        pnpm run check:react-native-native-release:ios -- \
            --version "$react_native_version" \
            --revision "$expected_revision"
        # Only stable releases from v7 onward have a SwiftPM mirror tag.
        swift_url=https://github.com/santi020k/lumen
        if [[ "$swift_version" != [0-6].* && "$swift_version" != *-* ]]; then
            swift_url=https://github.com/santi020k/lumen-swift
        fi
        node scripts/smoke-swift-package-candidate.mjs \
            --url "$swift_url" \
            --version "$swift_version"
        ;;
    *)
        print -u2 "Usage: run-native-checks.sh pull-request|published [react-native-version swift-version revision]"
        exit 1
        ;;
esac
