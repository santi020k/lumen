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

## Apple Watch companion delivery

The Apple playground prepares an independent watchOS companion inside the iPhone app archive.
The bundle identifier is `com.santi020k.lumen.playground.apple.watch`; the companion iPhone app
remains `com.santi020k.lumen.playground.apple`. Both use the version in
`apps/playground-apple/release.json` and the same live-resolved build number. Local packaging changes
do not establish that the next App Store candidate or its signing assets exist.

The public iOS delivery workflow on standard GitHub-hosted macOS includes the embedded watch app
in its existing archive and upload. It retains merged-main, reviewed-revision approval, required
checks, protected environment, and Infisical credential gates. No separate watch release job or
Xcode Cloud pipeline is needed for this public repository.

Before an authorized upload:

1. Confirm the existing Apple team has the watch App ID and one active App Store distribution
   profile matching the release certificate. Register or create missing Apple resources only with
   explicit authorization. The delivery resolver now requires phone, widget, and watch profiles;
   it fails before archiving if any is missing. Profile UUIDs are derived at runtime into temporary
   target-specific signing settings, including `LUMEN_WATCH_APP_STORE_PROFILE`.
2. Choose a valid next store version when preparing that release; the local companion preparation
   does not bump the current candidate version or assert it is available for reuse. Run the full
   canonical gate and Apple watch tests on the final revision at the authorized push/PR boundary.
3. Prepare the Apple Watch screenshots, icon and watch functionality/review notes for the existing
   iOS App Store Connect record. The generated watch icon is bundled locally; screenshots and store
   metadata must describe the actual candidate. Follow [Apple's watch metadata guidance](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-watchos-app-information/).
4. Use the existing iOS GitHub release workflow after merge and approval. The pre-upload archive
   check rejects a missing watch app, incorrect companion identity, dependent/watch-only flags, or
   a version/build mismatch. Signature and permissions checks cover the phone and nested watch
   payload. Confirm App Store Connect processing and TestFlight watch availability after upload.
5. Exercise installation with the paired iPhone and independent installation on Apple Watch, then
   verify navigation, demo interactions, VoiceOver, larger text, reduced motion, and Always On on
   the intended hardware before claiming physical-watch verification. This is a direct smoke check
   of the new product surface, not restoration of the retired device-evidence matrix or stability soak.

Apple allows an independent watch app with an iPhone companion. The companion relationship becomes
a lasting distribution choice after publication; forward recovery should fix the companion package
in a new build/version rather than attempting to revert to watch-only distribution. See
[Apple's companion conversion guidance](https://developer.apple.com/documentation/technotes/tn3157-updating-your-watchos-project-for-swiftui-and-widgetkit).

## Historical Lumen 2 release plan

The original Lumen 2 qualification plan (frozen-contract stability soak, real-consumer and
physical-device evidence ledgers, and the coordinated `2.0.0` graduation) no longer applies. Lumen 6
retired its contract, ledgers, synchronizer and graduation check. The plan is preserved in the
[Lumen 2 readiness archive](archive/lumen-2-readiness.md) and in this runbook at the
[`v5.4.0` tag](https://github.com/santi020k/lumen/blob/v5.4.0/docs/native-release-runbook.md).
