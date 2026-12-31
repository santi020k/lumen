# Lumen Playground for Huawei AppGallery

<!-- cspell:words arkuiplayground -->

The [listing drafts](listing.json) describe the native ArkUI app. Its bundle ID is
`com.santi020k.lumen.arkuiplayground`. Keep it distinct from the React Native preview and the
library published to ohpm. Confirm the bundle ID is available in AppGallery Connect before signing.
The app and entry module share a version. Increase the integer version code for every update.

## Review before submission

- Confirm the supported regions, publisher eligibility, app name and category in AppGallery Connect.
  Language support alone does not establish regional availability.
- Verify the [privacy policy](https://lumen.santi020k.com/privacy) and
  [support page](https://lumen.santi020k.com/support). The catalog runs offline. The entry manifest
  requests no permissions. Check the final merged permissions, dependencies, system share panel,
  clipboard behavior and local storage against the privacy answers.
- Complete the [device checklist](../README.md#verify-on-a-device) with a signed build on a phone and
  tablet. Start offline, switch to each language, relaunch, then clear favorites and recent items.
  Check large text, screen reader labels, keyboard navigation, reduced motion and both color schemes.
- Capture Home, Catalog, a component and a studio in each listing language from the actual build.
  Check launcher masking, splash contrast and the system back gesture. Keep captures free of
  credentials, personal data and build diagnostics.
- Confirm the update retains user preferences and opens saved components. Record the revision,
  build number, device and OS with the results before submitting for review.

## Emulator availability

On December 27, 2026, Emulator 6.1.1.200 listed phone and tablet images up through API 24.
Every listed phone and tablet download from this environment returned the mainland China
restriction. No phone or tablet image was installed. Check DevEco Device Manager for access
with the developer account or use a physical device. A listed version does not prove eligibility.
See [Huawei's emulator CLI guide](https://developer.huawei.com/consumer/en/doc/harmonyos-guides/ide-emulator-command-line/).
