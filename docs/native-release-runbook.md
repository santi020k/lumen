# Native release runbook

This runbook turns the [Lumen 2 readiness plan](archive/lumen-2-readiness.md) into an executable release
sequence. It does not authorize publishing, tagging, merging, or changing physical devices. Each
external action still requires the maintainer's explicit approval.

## Current release policy

Native real-consumer completion, physical-device evidence matrices, and the two-iteration stability
soak are removed from release validation and publication. Their checkers, readiness commands, and
completion warnings are removed; they are not offered as optional release steps. Existing historical
evidence records remain preserved and do not define current launch requirements.

Builds, automated tests, accessibility checks, package-consumer canaries, compatibility and migration
checks, security checks, provenance, and explicit release approval remain required where configured.

Android and public Apple store delivery run `check-approved-release-revision.mjs
--require-current-approval` before production credentials are fetched. This mode always validates
the matching approval contract and reviewed source, including after a library tag exists; ordinary
publication shortcuts do not authorize later store uploads. Any source change requires refreshed
exact-source approval before delivery. For patch and minor versions, retain the major milestone
contract's target version and refresh its reviewed revision to cover the current source.

## Swift package mirror

SwiftPM clones the whole repository at a package URL, so a consumer of the monorepo downloads its
full history, several gigabytes. From Lumen 7, apps add the Swift package from the slim
[`santi020k/lumen-swift`](https://github.com/santi020k/lumen-swift) mirror instead. Lumen 6 and
earlier stay on the monorepo URL.

The source stays in this repository. After the Release workflow succeeds on `main`,
[`sync-swift-package.yml`](../.github/workflows/sync-swift-package.yml) takes the latest stable tag
and copies `Package.swift`, `LICENSE`, `THIRD_PARTY_NOTICES.md` and the `packages/` folders the
manifest names into the mirror. It generates a README with the Xcode and SwiftPM instructions
for that tag and a `.spi.yml` requesting iOS documentation for all products. It commits only
when the package changed, and tags every release with the same `vX.Y.Z`
name, because SwiftPM resolves versions from tags. A rerun for a tag the mirror already has changes
nothing. Every target path in `Package.swift` must stay inside a `packages/<name>/` folder.

The public mirror uses `main` as its default branch. The workflow uses the write-enabled
`sync-swift-package v7 (santi020k/lumen)` deploy key scoped to that repository. Keep the original
`sync-swift-package workflow (santi020k/lumen)` key intact.

The dedicated **Lumen Swift Package** Infisical project holds the v7 key as
`SWIFT_PACKAGE_DEPLOY_KEY` at `prod:/swift-package`. Keep this project limited to the mirror
credential. The shared `github-actions-secrets` OIDC identity has the Viewer role there.
The `INFISICAL_SWIFT_PACKAGE_IDENTITY_ID` and `INFISICAL_SWIFT_PACKAGE_PROJECT_SLUG` variables
on `santi020k/lumen` select that identity and project.

After the deploy key is removed, the workflow checks the mirror tag over public HTTPS and
compares the tagged `Package.swift` and `.spi.yml` with the staged files. Only then does the
[workflow summary](https://github.com/santi020k/lumen/actions/workflows/sync-swift-package.yml)
show the exact SwiftPM dependency. A rerun repeats these checks without rewriting the tag.
Wait for this summary before starting [published native verification](../.github/workflows/verify-native-release.yml)
for a stable v7 release. Its Apple consumer resolves the mirror URL. Pull requests still use a
disposable local package.

### Swift Package Index

1. For `v7.0.0`, confirm the verified tag appears in the sync summary. Check the
   [package list](https://github.com/SwiftPackageIndex/PackageList/blob/main/packages.json) and
   [open requests](https://github.com/SwiftPackageIndex/PackageList/issues?q=is%3Aopen+lumen-swift)
   for `santi020k/lumen-swift` to avoid duplicates.
2. Submit the [prefilled request](https://github.com/SwiftPackageIndex/PackageList/issues/new?template=add_package.yml&title=Add+Lumen&list=https%3A%2F%2Fgithub.com%2Fsanti020k%2Flumen-swift.git)
   from the summary or this page in a browser. The [index's submission instructions](https://github.com/SwiftPackageIndex/PackageList#submitting-packages-using-an-ai-agent-or-script)
   explain why only the browser form applies the required labels.
3. Once the package is listed, use the maintainer link on its index page to copy the platform
   and Swift version badges into `packages/swift/README.md` and the mirror README template in
   `scripts/stage-swift-package.mjs`. The next stable sync publishes those badges.

Lumen uses SwiftPM for Apple apps and widgets. [CocoaPods trunk is read-only](https://blog.cocoapods.org/Future-of-Xcodeproj/).

`node --test scripts/stage-swift-package.test.mjs` checks the staging and the sync against a local
repository.

## Local wearable playgrounds

Apple Watch and Wear OS playground executables are for local development and automated validation
only. The public phone playgrounds expose App UI and Wearables sections for discovery and preview;
those previews do not install watch apps or establish physical-watch behavior.

The `LumenWatchPlayground` scheme and its simulator tests remain available, but the iPhone target
has no watch dependency or embedded watch payload. The watch scheme excludes archiving. The iOS
release resolves distribution profiles only for `com.santi020k.lumen.playground.apple` and its
`.widget` extension. Both local release preflight and the protected delivery script reject a
`Watch` payload in the iPhone archive before export or upload. Do not configure watch distribution
profiles, TestFlight delivery, screenshots, or watch review metadata for this release policy.

The Android `:wear` module remains a separate local test application. The Google Play workflow
builds and uploads only `:app` and its `app-release.aab`, using
`com.santi020k.lumen.playground.compose`. It does not publish the
`com.santi020k.lumen.playground.wear` application. Publishing the Lumen wearable library packages
is independent of publishing a playground application and follows the existing library gates.

Phone and widget delivery retains the merged-main requirement, exact-source approval, required
checks, protected environments, Infisical credentials, signature checks, and permissions checks.
Changing the local-only watch policy requires an explicit product and publication decision; a
phone playground release must not introduce watch distribution implicitly.

## Historical Lumen 2 release plan

The original Lumen 2 qualification plan (frozen-contract stability soak, real-consumer and
physical-device evidence ledgers, and the coordinated `2.0.0` graduation) no longer applies. Lumen 6
retired its contract, ledgers, synchronizer and graduation check. The plan is preserved in the
[Lumen 2 readiness archive](archive/lumen-2-readiness.md) and in this runbook at the
[`v5.4.0` tag](https://github.com/santi020k/lumen/blob/v5.4.0/docs/native-release-runbook.md).
