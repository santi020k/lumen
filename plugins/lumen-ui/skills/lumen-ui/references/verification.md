# Verify the Changed Interface

Use the consumer's existing checks and representative synthetic data. Select the interactions
changed by the task; this checklist does not require adding unrelated product states.

## Match Checks to the Target

Use the consumer's established commands and validation policy. `lumen_validate` statically checks
Astro, React, and Elements only; it does not compile or verify other adapters.

| Target                    | Relevant evidence                                                                                                   |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| Astro, React, Elements    | Types, lint, build, interaction tests, and browser rendering with the correct runtime or registration               |
| Dioxus                    | Cargo compilation/tests for selected renderer features and rendering on that renderer; respect Native/Blitz limits  |
| React Native              | Types, native app compilation, and iOS/Android behavior; Expo web evidence covers web only                          |
| SwiftUI                   | Compilation for the selected Apple destination and its touch, keyboard, remote, gaze/pointer, or watch interactions |
| WidgetKit                 | Widget extension compilation and affected families, rendering modes, text scaling, and accessibility                |
| Compose                   | Consumer Gradle compilation/tests/lint and Android phone/tablet behavior                                            |
| Wear OS                   | Wear module compilation and round-screen, TalkBack, touch/rotary behavior on a watch target                         |
| ArkUI                     | DevEco compilation of the consuming ArkTS app and actual HarmonyOS rendering; resolver tests alone are insufficient |
| React Native on HarmonyOS | Matching RNOH/port bundle, DevEco native build, and target startup/rendering; keep preview limitations explicit     |

Native component `supportedPlatforms`, selected Swift products, and Maven artifacts constrain
availability. Missing hardware or SDKs leave those checks unverified; do not substitute another
platform's passing result. Never describe catalog coverage as a successful authenticated agent
benchmark or a device accessibility pass.

## Interactions

- Overlays: open from the trigger, confirm initial focus, traverse focus with the keyboard,
  close with Escape and the visible close action, and verify focus returns to the trigger.
  Check nested dismissal when the changed surface includes nested overlays. On native targets,
  use the platform's supported focus and dismissal paths, including system back or remote actions.
- Forms: verify labels and error associations, invalid submission, pending and successful
  submission, and recovery from failure. Preserve entered values when validation fails or a
  supplemental surface closes, unless the requested product behavior intentionally resets them.
- Navigation and selection: verify keyboard activation, active/selected announcements, and
  the destination or application callback. Check pointer and touch paths where supported.
- Web `Select`: with the framework runtime enabled, verify the enhanced list, keyboard paths,
  focus, mobile layout, and the native fallback. A missing runtime is not a reason to switch to
  `NativeSelect`.
- Async content: verify the relevant loading, empty, error, and recovery states. Keep retry,
  persistence, and authorization policy in the consumer.
- Charts: verify real zeros, missing values, unique identities, readable exact values, and
  supported keyboard inspection. Read the visualization reference for encoding-specific checks.
- Adaptive overlays: follow the same task in the desktop dialog and phone sheet. Open the
  keyboard on the last field, show a validation message and scroll to the actions. Check that
  the focused field and its feedback stay visible above the keyboard and any pinned footer.
- Motion: reverse an expanding panel mid-transition, change steps quickly and jump directly
  to a section by anchor. The final content, selection and focus should match the last input.
  Enable reduced motion during playback and check that no heading or action stays hidden.

## Rendered Evidence

For material visual changes, capture before and after at the same route, viewport, theme,
synthetic data, and interaction state when the app can run locally. Capture only the result for
new surfaces. Use phone and desktop widths for responsive changes and both themes when appearance
changes. Check long translated labels, enlarged text, overflow, shared borders, and visible focus.
Respect reduced motion and verify that clipping does not hide focus rings or overlays.

For a product page, compare the subject crop and reading order at both widths. Try the
longest product name and a missing photo. The price and action should still belong to the
right item. If decorative dots sit behind text, check the busiest frame in both themes and
confirm the decoration does not intercept clicks or obscure the focus ring.

At phone width, look for these and fix them before handoff:

- Words, email addresses, numbers, or percentages broken across lines, and labels squeezed into a
  column narrower than their content.
- Table rows that separate a record's actions from the record or turn them into a labelled row.
  Records and condensed tables respond to their own width (under 48rem), so also check a table in a
  narrow column on a desktop viewport.
- Initials, icons, and badges off center inside their frame.
- Controls on a new page or app that are taller or shorter than the same controls on existing pages,
  and colors, variants, or spacing that no existing page uses for the same meaning.

For native adapters, use their supported platform, accessibility, and text-scaling conventions.
Distinguish compilation, simulator/emulator checks, and physical-device evidence. An unavailable
browser or device leaves that behavior unverified; source inspection does not prove it worked.

## Handoff

Report the changed behavior, commands actually run and their results, rendered evidence, and
remaining limitations. Distinguish local source, installed package, published catalog, and deployed
application evidence. Screenshots and automated accessibility scans supplement interaction tests;
they do not establish WCAG certification. Keep screenshots temporary unless the project tracks
visual baselines, and exclude credentials and personal data.
