Motion is the part of an interface people notice least when it is right and most when it is wrong. A panel that slides in from the edge it belongs to saves a moment of reorientation; a button that makes every click wait a third of a second costs that moment again and again. This post covers how I decide which is which in Lumen, and how those decisions carry from the web to native apps.

## Motion that earns its place

Motion has three honest jobs.

- Orientation: it shows where something came from and where it went. A Lumen sheet enters from the side and a drawer rises from the bottom, so the panel's movement explains its relationship to the page.
- Continuity: it connects two states of the same thing. [MotionGroup](/docs/components/motion-group) animates keyed list children: a moved item travels from its old position, a new one fades up, and a removed one fades out as an inert, hidden copy while the real element is already gone.
- Feedback: it confirms that an action registered, such as a press, or a save that moves from a spinner to a success message.

The test I use: turn the animation off and watch. If the person loses information about what changed, the motion was doing a job. If nothing is lost, it was decoration, and decoration should be rare, short, and easy to skip.

Motion hurts when it adds latency to something people do repeatedly, moves text they are trying to read, loops without end, or animates every card on a page. Large or scroll-linked movement can also make people with vestibular disorders unwell. WCAG 2.3.3 [Animation from Interactions](https://www.w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html) (Level AAA) asks that motion triggered by interaction can be turned off unless it is essential. 2.2.2 [Pause, Stop, Hide](https://www.w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html) (Level A) requires a way to pause, stop, or hide moving content that starts on its own, lasts more than five seconds, and sits beside other content.

Lumen's brand guide rules out marquees. When a page needs one anyway, the [Marquee](/docs/components/marquee) component shows what that criterion looks like as defaults: a visible pause control, a pause on hover and keyboard focus, and a static line under reduced motion.

## A small timing vocabulary

Lumen defines five durations, exposed on the web as CSS custom properties:

- `--ui-duration-fast`, 120ms, for compact feedback such as a press.
- `--ui-duration`, 160ms, for ordinary state changes.
- `--ui-duration-slow`, 300ms, for entrances and overlays.
- `--ui-duration-entrance`, 700ms, for editorial reveals and split text.
- `--ui-duration-scene`, 1000ms, for curtains and page-level transitions.

Four easing curves go with them: `--ui-ease` for interaction, `--ui-ease-emphasized` for entrances, `--ui-ease-in-out` for movement between two resting states, and `--ui-ease-accelerate` for exits that leave the screen.

The vocabulary is small on purpose. Controls get the fast or standard duration, because nothing a person clicks repeatedly should wait 300ms. The entrance and scene durations are for a few editorial moments and never for controls or feedback.

```css
.filters-drawer {
  transition: translate var(--ui-duration-slow) var(--ui-ease-emphasized);
}

.filters-drawer[data-state="closed"] {
  translate: 0 100%;
  transition-timing-function: var(--ui-ease-accelerate);
}
```

Opening uses the emphasized curve because the drawer settles into place. Closing uses the accelerating curve because the drawer leaves and never settles. There is no reduced-motion branch here, and none is needed: under `prefers-reduced-motion: reduce`, Lumen's foundation stylesheet collapses every animation and transition to 1ms and a single iteration. The drawer still opens and closes; it just arrives at once.

## Reduced motion is a design

The [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) media feature reports that someone asked their operating system for less movement. Less movement does not mean less feedback. Lumen's brand guide pairs each interaction role with its reduced form: a press keeps its color change without moving, a selection changes at once, an overlay appears immediately with the same focus and dismissal behavior, and an async action shows static progress text with the same outcome announcement.

Lumen honors the preference in three layers:

- CSS. Besides the foundation collapse, components switch off on their own: [Parallax](/docs/components/parallax) and ViewProgress stay static, and Collapsible and Accordion open without the height transition.
- A local setting. With the optional `@santi020k/lumen/styles/motion.css` stylesheet, `data-ui-motion="reduce"` on a container removes CSS motion inside it, which suits an in-app preference. It can only reduce. An application must never override the system preference to force animation back on.
- JavaScript. Lumen's helpers check the system preference and `data-ui-motion` themselves, with or without that stylesheet. `animateLumenPresence` resolves to `'skipped'` instead of animating, and cancels a running animation if the preference switches mid-flight. `runLumenViewTransition` still runs your update exactly once, without the view transition.

## Content first, motion second

Animation must never be the only way content arrives. [ScrollReveal](/docs/components/scroll-reveal) hides its content only after its controller binds, so server-rendered text stays readable without JavaScript. Once bound, it still shows its content at once under reduced motion, when keyboard focus lands inside, when the element can never reach its visibility threshold, or when the browser lacks `IntersectionObserver`. MotionGroup shows a waiting item immediately when it is focused or pressed, and caps how long any entering item can wait at 2000ms. [AnimatedNumber](/docs/components/animated-number) keeps one stable accessible value while its digits move.

For your own insertions and removals, `animateLumenPresence` from `@santi020k/lumen-core` animates presentation only. Your framework mounts and removes the element, and your code owns focus:

```tsx
import { animateLumenPresence } from '@santi020k/lumen-core'

await animateLumenPresence(panel, { preset: 'slide-up' })

// Move focus out of the panel first, then disable it and exit.
panel.inert = true
const result = await animateLumenPresence(panel, { phase: 'exit' })
if (result === 'cancelled') panel.inert = false
else panel.remove()
```

The presets are `fade`, `slide-up`, and `scale`, and the durations are the five tokens above. The promise resolves to `'finished'`, `'cancelled'`, or `'skipped'`. A cancelled exit usually means a newer request took over the element, for example because it reopened, so it must stay in the document.

## Try it in the playground

The [motion playground](/docs/motion-playground) runs these pieces on real components. Pick a presence preset and a duration from fast to scene, then replay an entrance, expand a native disclosure, open a dialog, a bottom drawer, or a side sheet, run a simulated save, and add or remove list items. Its motion preference control switches the whole playground to reduced motion through `data-ui-motion`, without touching your operating system setting.

Run every demo twice, once in each mode. In the reduced pass, every change should still be visible and announced: the status line still reports the save, and the list count still updates. If something only makes sense while it moves, it needs a static explanation.

## Native apps

Motion values live in the canonical token document, `tokens/lumen.tokens.json`, and a generator writes them into every adapter. SwiftUI gets `LumenMotion.slowDuration` in seconds and `LumenMotion.emphasizedEasing` as a cubic Bézier. Jetpack Compose gets `LumenMotion.SlowDurationMillis` and `LumenMotion.EmphasizedEasing`. React Native reads `durations` from the Lumen theme, and the ArkUI pilot receives the same values. The numbers match; the units follow each platform.

The adapters follow platform conventions instead of reproducing web transitions. In React Native, Lumen components ask `AccessibilityInfo.isReduceMotionEnabled()`: `LumenEntrance` renders its final state at once when the setting is on, and overlays start without animation until the platform answers. When your own SwiftUI code animates, apply the same tokens and the same check:

```swift
import LumenUI
import SwiftUI

struct FiltersToggle: View {
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Binding var isExpanded: Bool

    var body: some View {
        Button("Toggle filters") {
            let curve = LumenMotion.emphasizedEasing
            let animation = Animation.timingCurve(curve.x1, curve.y1, curve.x2, curve.y2, duration: LumenMotion.slowDuration)

            withAnimation(reduceMotion ? nil : animation) {
                isExpanded.toggle()
            }
        }
    }
}
```

Before you ship a transition, name its job: orientation, continuity, or feedback. Then turn on reduced motion and confirm the change is still clear. If you can't name the job, delete the animation; if the reduced version loses information, add a static cue before you add more movement.
