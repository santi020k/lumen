# Component motion inventory, December 2026

This source review covers revision `8ecfb16e9` on December 26, 2026. It records what was in the
catalogs before the [7.2 review](../feature-roadmap.md#lumen-72-component-and-motion-review).
The counts describe source code. They cannot establish whether an animation plays smoothly.

## Why the existing screenshots miss a snap

The [catalog screenshots](../../tests/visual/components.spec.ts) request reduced motion in both
themes. An accordion that jumps straight to its final size and one that animates smoothly can
produce identical screenshots. The earlier React Native fix illustrated this with a local
“How to play” example. The indicator turned while the content jumped. On iOS, a collapsed
frame constrained the first measurement to the padding. Measuring the body at its natural
height during the transition fixed the open and close sequence, including nested “Trip rules”.

## Web components

All 295 names in the [web registry](../../registry/lumen.registry.json) matched the
[core catalog](../../packages/core/src/components.ts) and the bundled MCP catalog. All had
Dioxus metadata. The [web CSS map](../../registry/web-css.json) had 17 additional entries for
parts and helpers such as `TabsTrigger` and `PopoverPanel`.

| Registry category | Components | CSS motion declarations | Runtime behavior list |
| ----------------- | ---------: | ----------------------: | --------------------: |
| Actions           |         10 |                       8 |                     5 |
| AI                |          8 |                       8 |                     3 |
| Brand             |          4 |                       3 |                     0 |
| Data display      |         88 |                      43 |                    19 |
| Feedback          |         18 |                      11 |                     5 |
| Forms             |         48 |                      28 |                    20 |
| Interaction       |          2 |                       1 |                     0 |
| Layout            |         69 |                      22 |                     6 |
| Media             |          3 |                       2 |                     0 |
| Navigation        |         26 |                      17 |                    11 |
| Overlays          |         19 |                      16 |                    15 |
| **Total**         |    **295** |                 **159** |                **84** |

For each name, the scan followed the [generated component imports](../../packages/core/styles/components)
into the shared CSS parts and counted the component once if it found an `animation` or `transition`
declaration, including properties such as `transition-duration`. Rules from dependencies and
rules that suppress movement also count.
Runtime membership came from [the behavior list](../../tests/a11y/component-coverage.ts).

The two columns overlap for 72 components. Another 87, including `Accordion`, `Collapsible`
and `Card`, had CSS declarations outside that behavior list. Twelve, including `TagGroup`, were
on the list without a matching CSS declaration. The remaining 124 still need a decision about
intended motion. Scripts, browser controls and optional styles can all move independently.

## Animations outside the component count

The scan found 58 distinct named CSS keyframes across the authored Lumen stylesheets.
The [main styles](../../packages/lumen/styles.css) defined 46,
[route motion](../../packages/lumen/styles/route-motion.css) defined ten and
[world maps](../../packages/lumen/styles/world-map.css) defined two. Generated copies were excluded.

Other motion has no dedicated keyframe name. Examples include the three
[presence presets](../../packages/core/src/motion.ts), [list movement](../../packages/core/src/motion-workflows.ts),
[living icons](../../packages/core/src/living-icon.ts), [scroll effects](../../packages/core/src/scroll-motion.ts)
and [Dioxus drawing and playback](../../packages/dioxus/src/motion). The shared
[tokens](../../tokens/lumen.tokens.json) distinguish short control feedback from longer entrances
and scene changes, with separate easing curves and springs.

## Native and desktop components

The [native registry](../../registry/native-components.json) contained 155 shared entries and
29 platform-specific entries. Each declared symbol appeared in its adapter's source directories.
A single shared entry can have several implementations.

| Adapter      | Shared entries | Platform-specific entries |   Total |
| ------------ | -------------: | ------------------------: | ------: |
| React Native |            147 |                         7 |     154 |
| SwiftUI      |            155 |                        14 |     169 |
| Compose      |            155 |                         8 |     163 |
| ArkUI        |            129 |                         0 |     129 |
| **Total**    |        **586** |                    **29** | **615** |

[GPUI](../../packages/gpui/src/lib.rs) and [GPUI Community Edition](../../packages/gpui-ce/src/lib.rs)
have separate exports outside that registry. Their dot renderers read the app's reduced motion
setting. [Community Edition](../../packages/gpui-ce/README.md#dot-components) relies on the host
to supply it.

## Findings from the expansion example

- On the web, the [optional stylesheet](../../packages/lumen/styles/motion.css) animates the
  body of native details elements only where the browser supports the required CSS. Immediate
  expansion is the documented fallback. The indicator can still have its own transition.
- [React Native](../../packages/react-native/src/expandable-content.tsx) keeps the body mounted
  through exit. [SwiftUI Disclosure](../../packages/swift/Sources/LumenUI/ContentComponents.swift)
  animates a header tap, while [SwiftUI Accordion](../../packages/swift/Sources/LumenUI/EverydayDisclosureComponents.swift)
  attaches its animation to the indicator and conditionally inserts the body.
- Compose [Disclosure](../../packages/compose/src/main/kotlin/com/santi020k/lumen/ContentComponents.kt)
  and [Accordion](../../packages/compose/src/main/kotlin/com/santi020k/lumen/EverydayControls.kt)
  animate rotation and conditionally show the body. The Compose
  [motion preference helper](../../packages/compose/src/main/kotlin/com/santi020k/lumen/ParityStyles.kt)
  remembers the animator scale by resolver. Changing the scale while a panel is open is a
  separate case from launching with motion disabled.
- ArkUI [Disclosure](../../packages/arkui/src/main/ets/components/LumenDisclosure.ets) and
  [Accordion](../../packages/arkui/src/main/ets/components/LumenAccordion.ets) switch the icon
  and conditionally render content. Whether a host supplies motion needs device evidence.

These source differences identify cases for playback. The inventory did not exercise every
adapter or establish a defect in each implementation.
