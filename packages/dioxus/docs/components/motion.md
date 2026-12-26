# Motion components

<!-- cspell:words onvisible -->

Dots, a motion toggle, reveals, effects, marquee, scroll motion, text motion, animated numbers, and
brand decoration. Most of Lumen's motion is CSS-driven: these components render the same classes,
data attributes, and custom properties as `@santi020k/lumen-react`, and the shared stylesheet
animates them. `DotField`, `DotSurface`, `DotVeil`, and `DotShape` draw on a canvas with the same
code as the other Lumen adapters, which the crate embeds. Every example below compiles as a test and
appears on the Lumen documentation site.

Behavior that needs browser observers runs on the web and desktop and mobile webviews through
Dioxus's `onvisible`, `onpointermove`, and `document::eval`. Dioxus Native (Blitz) runs no
JavaScript and has no visibility, pointer, or mounted events yet, so those components settle in
their static, fully visible state there, the same fallback lumen-react uses without
`IntersectionObserver`. Reveals read `prefers-reduced-motion` after mount. List motion also
responds to preference changes and to `data-ui-motion="reduce"` on the list or its ancestors.

Durations shared by `ScrollReveal`, `RevealGroup`, `SplitText`, and `AnimatedNumber` use
`MotionDuration`: `Fast`, `Standard`, `Slow` (default), `Entrance`, or `Scene`.

## DotField

A lattice of dots with a slow wave through it, for heroes and empty areas. The dots are decorative
and hidden from assistive technology.

| Prop          | Type         | Default  | Description                                                     |
| ------------- | ------------ | -------- | --------------------------------------------------------------- |
| `backdrop`    | `bool`       | `false`  | Fills the parent behind its content instead of wrapping its own |
| `calm`        | `bool`       | `true`   | Keeps dots away from text and pictures                          |
| `density`     | `DotDensity` | `Medium` | `Low`, `Medium`, or `High`                                      |
| `interactive` | `bool`       | `true`   | The pointer pushes dots, and a click sends a ripple             |
| `tone`        | `DotTone`    | `Brand`  | `Brand`, `Accent`, or `Neutral`                                 |
| `children`    | `Element`    |          | Content placed over the dots                                    |

```rust
rsx! {
    DotField { density: DotDensity::High, style: "padding: 48px;",
        h2 { "Launch week" }
        p { "Five days of releases." }
    }
}
```

Renderer notes: browsers and webviews draw the wave on a canvas after mount, and pause it while it
is off screen. Reduced motion shows one still frame. Dioxus Native and server-rendered pages show
the CSS lattice. Blitz skips a repeated gradient with more than 500 tiles, so on Native a field over
about 128,000 square pixels at `Medium` density shows its content without the lattice.

## DotSurface

A surface that comes apart into dots while it is pending and settles into its content. The content
keeps its size from the start, but it can't be seen, focused, or read until the status is `Ready`.

| Prop       | Type               | Default   | Description                                          |
| ---------- | ------------------ | --------- | ---------------------------------------------------- |
| `status`   | `DotSurfaceStatus` | `Pending` | `Pending`, `Ready`, or `Error`                       |
| `label`    | `Option<String>`   |           | Announced text for the status, such as "Adding card" |
| `tone`     | `DotTone`          | `Brand`   | Color of the loose dots                              |
| `children` | `Element`          |           | The finished content                                 |

```rust
let mut status = use_signal(DotSurfaceStatus::default);

rsx! {
    DotSurface {
        label: if status() == DotSurfaceStatus::Ready { "Card added" } else { "Adding card" },
        status: status(),
        Card { CardContent { "Visa ending in 4242" } }
    }
    Button { onclick: move |_| status.set(DotSurfaceStatus::Ready), "Finish" }
}
```

`Error` keeps the content hidden, so show the reason and a way to retry next to the surface.

Renderer notes: the dots need a browser or webview. On Dioxus Native the surface shows a CSS lattice
until it is ready, then its content. Blitz skips that lattice on surfaces over about 40,000 square
pixels, so put a `DotStatus` next to a large one.

## DotVeil

Loose dots over a spoiler, a code, or an answer until someone asks for it. The content keeps its
size, and a button below it shows and hides it. Pressing the dots does the same.

It hides content from view and does not protect it: the content is in the page source. For a value
that must not be in the page, use [`SecretValue`](content.md#secretvalue) with `load_value`.

| Prop             | Type                         | Default   | Description                                                   |
| ---------------- | ---------------------------- | --------- | ------------------------------------------------------------- |
| `label`          | `String`                     | required  | Names what is covered. The button says "Show" or "Hide" first |
| `labels`         | `DotVeilLabels`              | English   | Replaces the button text; `{label}` stands for the label      |
| `open`           | `Option<bool>`               |           | Controls the veil. Update it from `on_open_change`            |
| `default_open`   | `bool`                       | `false`   | Shows the content from the start when `open` is not set       |
| `on_open_change` | `Option<EventHandler<bool>>` |           | Receives the requested state                                  |
| `tone`           | `DotTone`                    | `Neutral` | `Neutral`, `Brand`, or `Accent`                               |
| `id`             | `Option<String>`             | generated | Id of the veil, and the start of its content's id             |
| `children`       | `Element`                    |           | The covered content                                           |

```rust
rsx! {
    DotVeil { label: "the ending",
        p { "The lighthouse keeper wrote every letter." }
    }
}
```

While it is closed, the content can't be seen, focused, or read by a screen reader. To change the
button text, pass
`DotVeilLabels { show: Some("Reveal {label}".into()), hide: Some("Cover {label}".into()) }`.

Renderer notes: the dots need a browser or webview, where they follow the lines of text and clear from
the pressed point. Reduced motion shows still dots and opens at once. On Dioxus Native a CSS lattice
covers the content, and Blitz skips that lattice on content over about 18,000 square pixels, such as
300 by 60, so a larger area looks empty until it opens. Controls under a closed veil still take focus
and presses there, so cover only text and pictures.

## DotStatus

A loader whose dots become the check or the cross, so a result replaces the loader without moving
anything. Without a `label` it is decorative.

| Prop      | Type               | Default    | Description                                                    |
| --------- | ------------------ | ---------- | -------------------------------------------------------------- |
| `status`  | `DotStatusState`   | `Pending`  | `Pending`, `Success`, or `Error`                               |
| `pattern` | `DotStatusPattern` | `Ripple`   | Movement while pending: `Ripple`, `Orbit`, or `Scan`           |
| `size`    | `DotStatusSize`    | `Md`       | `Sm` (5 dots a side), `Md`, or `Lg` (9 dots a side)            |
| `tone`    | `DotStatusTone`    | `Semantic` | `Semantic` colors, or `Inherit` the text color, as in a button |
| `label`   | `Option<String>`   |            | Announced text for the current status                          |

```rust
let mut status = use_signal(DotStatusState::default);

rsx! {
    DotStatus {
        label: match status() {
            DotStatusState::Success => "Published",
            _ => "Publishing",
        },
        pattern: DotStatusPattern::Orbit,
        status: status(),
    }
    Button { onclick: move |_| status.set(DotStatusState::Success), "Finish" }
}
```

Renderer notes: CSS animates it, so it needs no script. Reduced motion and Dioxus Native show the
pattern as dots of different sizes. On Native its colors follow the nearest `LumenTheme`.

## DotShape

Text or an inline SVG drawn in dots. A new value sends the same dots to the new shape. The text or
SVG stays in the page for assistive technology, search, and copying.

| Prop          | Type             | Default | Description                                                    |
| ------------- | ---------------- | ------- | -------------------------------------------------------------- |
| `text`        | `Option<String>` |         | Text to draw                                                   |
| `children`    | `Element`        |         | One inline `svg`, used when `text` is unset                    |
| `label`       | `Option<String>` |         | Names the shape. An SVG needs it; text names itself            |
| `count`       | `Option<u32>`    |         | Exact number of dots, clamped to 40..=5000. 0 uses the default |
| `interactive` | `bool`           | `true`  | The pointer pushes the dots apart                              |
| `tone`        | `DotTone`        | `Brand` | `Brand`, `Accent`, or `Neutral`                                |

```rust
let mut attendees = use_signal(|| 248);

rsx! {
    DotShape { style: "font-size: 96px; font-weight: 800;", text: attendees().to_string() }
    Button { onclick: move |_| attendees += 1, "Add an attendee" }
}
```

Renderer notes: the dots need a browser or webview. Dioxus Native and server-rendered pages show the
text or SVG as it is.

## MotionToggle

A button that pauses every Lumen animation on the page and remembers the choice. Offer one on pages
where motion runs for more than five seconds.

| Prop          | Type                               | Default          | Description                                                   |
| ------------- | ---------------------------------- | ---------------- | ------------------------------------------------------------- |
| `label`       | `String`                           | `"Pause motion"` | Accessible name. It stays the same, as `aria-pressed` changes |
| `storage_key` | `Option<String>`                   | `lumen-motion`   | localStorage key, shared with the other Lumen adapters        |
| `onclick`     | `Option<EventHandler<MouseEvent>>` |                  | Runs first; `prevent_default` keeps the current state         |

```rust
let motion = use_motion_toggle(None);

rsx! {
    div { "data-ui-motion": motion.paused().then_some("reduce"),
        MotionToggle {}
        DotStatus { label: "Publishing" }
    }
}
```

Renderer notes: in browsers and webviews the toggle restores a saved pause after mount, sets
`data-ui-motion="reduce"` on the document root, and dispatches `ui:motion-change` from it. Lumen
hides it when the system already asks for reduced motion. Dioxus Native has no document root or
storage, so apply the pause yourself, as in the example: `use_motion_toggle` returns the state that
every toggle shares, with `paused()` and `set_paused(bool)` for a control of your own.

## Particles

A decorative field of drifting particles, hidden from assistive technology. Deprecated since 7.1:
use [`DotField`](#dotfield), which takes the same densities as `DotDensity` and keeps its content
readable. `Particles` keeps working for the rest of Lumen 7.

| Prop       | Type               | Default  | Description                                         |
| ---------- | ------------------ | -------- | --------------------------------------------------- |
| `density`  | `ParticlesDensity` | `Medium` | `Low` (15), `Medium` (25), or `High` (40) particles |
| `children` | `Element`          |          | Content placed in the field before the particles    |

```rust
rsx! {
    Particles { density: ParticlesDensity::Low,
        div { style: "padding: 24px;", "Launch week" }
    }
}
```

Renderer notes: like lumen-react, the first render has no particles; they are generated after
mount with fresh positions. Browsers that report reduced motion skip them. On Native they render,
and Lumen's CSS hides them under `prefers-reduced-motion`.

## ScrollReveal

Fades or slides its content in when it scrolls into view.

| Prop        | Type              | Default | Description                                                |
| ----------- | ----------------- | ------- | ---------------------------------------------------------- |
| `animation` | `RevealAnimation` | `Fade`  | `Fade`, `SlideUp`, `Scale`, `Curtain`, or `Rule`           |
| `delay`     | `f64`             | `0`     | Milliseconds before the entrance; negative values become 0 |
| `distance`  | `RevealDistance`  | `Md`    | Slide-up travel: `Sm`, `Md`, or `Lg`                       |
| `duration`  | `MotionDuration`  | `Slow`  | Transition length                                          |
| `once`      | `bool`            | `true`  | When false, hides again after leaving the viewport         |
| `threshold` | `f64`             | `0.15`  | Clamped to 0..=1 and written to `data-ui-reveal-threshold` |
| `style`     | `Option<String>`  |         | Inline style; the delay property is appended               |

```rust
rsx! {
    ScrollReveal { animation: RevealAnimation::SlideUp, delay: 120,
        Card { CardContent { "Revealed on scroll." } }
    }
}
```

Renderer notes: the first render is visible, like lumen-react's server markup. On the web and
desktop the element binds after mount (`data-ui-scroll-reveal-bound="true"` hides it) and reveals
on its first `onvisible` event; focus inside shows it at once. The renderers' shared observer
reports any visible area, so the reveal starts as soon as part of the element is visible rather
than at `threshold`. On Native, under reduced motion, and without `IntersectionObserver`, it adds
`is-revealed` without binding, so content shows without animation.

## RevealGroup

Reveals its direct children one after another when the group scrolls into view.

| Prop                                                 | Type              | Default   | Description                                             |
| ---------------------------------------------------- | ----------------- | --------- | ------------------------------------------------------- |
| `animation`                                          | `RevealAnimation` | `SlideUp` | Entrance of every child                                 |
| `stagger`                                            | `f64`             | `80`      | Milliseconds between children; negative values become 0 |
| `delay`                                              | `f64`             | `0`       | Milliseconds before the first child                     |
| `distance`, `duration`, `once`, `threshold`, `style` |                   |           | As in `ScrollReveal`                                    |

```rust
rsx! {
    RevealGroup { stagger: 120,
        Card { CardContent { "Tokens" } }
        Card { CardContent { "Components" } }
        Card { CardContent { "Adapters" } }
    }
}
```

Renderer notes: as `ScrollReveal`. After binding on the web and desktop, a script numbers every
group child with `--ui-reveal-index` for the stagger, as lumen-react's effect does; children added
later keep index 0.

## VisualEffect

A decorative effect layer behind its content.

| Prop        | Type                  | Default | Description                                                          |
| ----------- | --------------------- | ------- | -------------------------------------------------------------------- |
| `variant`   | `VisualEffectVariant` | `Mesh`  | `Mesh`, `Aurora`, `Spotlight`, `Grain`, `Border`, `Draw`, or `Depth` |
| `animated`  | `bool`                | `false` | Runs the effect's ambient animation                                  |
| `intensity` | `f64`                 | `0.5`   | Clamped to 0..=1; non-finite values use 0.5                          |
| `style`     | `Option<String>`      |         | Inline style; the intensity is appended                              |

```rust
rsx! {
    VisualEffect {
        variant: VisualEffectVariant::Spotlight,
        intensity: 0.7,
        style: "min-height: 160px; padding: 24px;",
        "Move the pointer over this panel."
    }
}
```

Renderer notes: the spotlight follows mouse and pen pointers on the web and desktop, reading the
root's bounds when the pointer enters, and returns to the center on pointer leave or focus out.
Touch pointers and reduced motion leave it centered. Dioxus Native has no pointer or mounted
events yet, so its spotlight rests in the center.

## Marquee

A looping band of short items such as logos, tags, or announcements.

| Prop             | Type                 | Default                                | Description                                             |
| ---------------- | -------------------- | -------------------------------------- | ------------------------------------------------------- |
| `items`          | `Vec<String>`        | `[]`                                   | Short text items, trimmed; blank ones are dropped       |
| `children`       | `Element`            |                                        | `li` items, used when `items` is empty                  |
| `decorative`     | `Option<bool>`       | `true` for items, `false` for children | Hides the band from assistive technology                |
| `label`          | `Option<String>`     |                                        | Accessible group name when not decorative               |
| `direction`      | `MarqueeDirection`   | `Start`                                | `Start`, `End`, `Up`, or `Down`                         |
| `speed`          | `MarqueeSpeed`       | `Normal`                               | `Slow`, `Normal`, or `Fast`                             |
| `duration`       | `Option<f64>`        |                                        | Seconds per loop, clamped to 2..=600; overrides `speed` |
| `gap`            | `Option<MarqueeGap>` |                                        | `Sm`, `Md`, `Lg`, or `Xl`                               |
| `outline`        | `MarqueeOutline`     | `None`                                 | `Alternate` outlines every second text item             |
| `separator`      | `String`             | `"•"`                                  | Drawn after each text item; empty for none              |
| `fade`           | `bool`               | `false`                                | Masks both travel edges                                 |
| `pause_control`  | `bool`               | `true`                                 | Renders a native checkbox that pauses the band          |
| `pause_label`    | `Option<String>`     | `"Pause animation"`                    | Text of the pause control                               |
| `pause_on_hover` | `bool`               | `true`                                 | Pauses while hovered                                    |

```rust
rsx! {
    Marquee {
        items: vec!["Astro".to_string(), "React".to_string(), "Dioxus".to_string()],
        fade: true,
    }
    Marquee { label: "Partners",
        li { "Acme" }
        li { "Harbor" }
    }
}
```

Renderer notes: the loop and the pause control are CSS, so they need no JavaScript; the pause
checkbox relies on `:has()`, which Native supports only where Blitz does. The `li` children render
twice, once visible and once in an `aria-hidden`, `inert` copy. lumen-react strips `id` props
from that copy; Dioxus cannot rewrite an `Element`, so do not put `id` attributes on marquee
children.

## Parallax

Moves its direct children while the root crosses the viewport, with a CSS scroll-driven animation.

| Prop    | Type             | Default | Description                                                         |
| ------- | ---------------- | ------- | ------------------------------------------------------------------- |
| `from`  | `Option<f64>`    | `-6`    | Start offset in percent of each child's height, clamped to -50..=50 |
| `to`    | `Option<f64>`    | `6`     | End offset in percent, clamped to -50..=50                          |
| `zoom`  | `Option<f64>`    | `1`     | Constant scale, clamped to 1..=1.5                                  |
| `clip`  | `bool`           | `false` | Clips the moving children to the root's box                         |
| `style` | `Option<String>` |         | Inline style; the parallax properties are appended                  |

```rust
rsx! {
    Parallax { clip: true, zoom: 1.2, style: "height: 200px;",
        img { alt: "Mountains at dawn", src: "/mountains.jpg" }
    }
}
```

Renderer notes: decorative only. Children rest in place where scroll-driven animations are
unsupported, which includes Dioxus Native today, and under reduced motion.

## ViewProgress

Scrubs the registered `--ui-view-progress` number from 0 to 1 on its root while it crosses the
viewport, for content styled from that property.

| Prop    | Type                | Default | Description                            |
| ------- | ------------------- | ------- | -------------------------------------- |
| `range` | `ViewProgressRange` | `Cover` | `Cover`, `Contain`, `Entry`, or `Exit` |

```rust
rsx! {
    ViewProgress { range: ViewProgressRange::Entry,
        div { class: "ui-card", "Progress follows the scroll position." }
    }
}
```

Renderer notes: the property rests at 1 where scroll-driven animations are unsupported, which
includes Dioxus Native today, and under reduced motion.

## MotionGroup

A container that animates moves, entrances and exits. Give direct children a stable `key`
and a unique `data-ui-motion-key`. Children with missing or duplicate motion keys skip
ambiguous moves.

| Prop         | Type                  | Default    | Description                                                    |
| ------------ | --------------------- | ---------- | -------------------------------------------------------------- |
| `duration`   | `MotionGroupDuration` | `Standard` | `Fast`, `Standard`, or `Slow` using the scoped duration tokens |
| `enter_exit` | `bool`                | `true`     | Fades entering and departing children                          |

```rust
let mut releases = use_signal(|| vec!["v6.0", "v5.4", "v5.3"]);

rsx! {
    MotionGroup {
        for release in releases() {
            Badge { key: "{release}", "data-ui-motion-key": release, "{release}" }
        }
    }
    Button { onclick: move |_| releases.write().rotate_left(1), "Rotate" }
}
```

Web and webview renderers measure list changes with `MutationObserver` and animate them with
Web Animations. Dioxus owns the actual order and focus. An inert copy fades after removal,
except for custom elements and active media. A new update during a move settles immediately.
Dioxus Native, reduced motion and browsers without these APIs show the final state directly.

## TextRoll

A short label inside a link or button that rolls upward when its nearest interactive ancestor is
hovered or focused. Assistive technology reads the label once.

| Prop      | Type             | Default | Description                                                |
| --------- | ---------------- | ------- | ---------------------------------------------------------- |
| `text`    | `String`         |         | The label; leave it empty to roll `children` as one line   |
| `mode`    | `TextRollMode`   | `Line`  | `Line` or `Chars` (per-character stagger)                  |
| `stagger` | `Option<f64>`    | `18`    | Milliseconds between glyphs, rounded and clamped to 0..=60 |
| `style`   | `Option<String>` |         | Inline style; the stagger is appended                      |

```rust
rsx! {
    a { href: "/docs",
        TextRoll { mode: TextRollMode::Chars, text: "Read the docs" }
    }
}
```

Renderer notes: the roll is pure CSS. Chars mode falls back to line mode for blank labels and
labels over 160 glyphs. Glyphs are split with a linear grapheme scan that keeps emoji sequences,
flags, and common combining marks whole; lumen-react uses `Intl.Segmenter`, so rare scripts may
split differently.

## SplitText

Splits text into masked words or characters that rise in sequence; assistive technology reads one
visually hidden copy. Decorative fragments use CSS-generated content, so the DOM contains the
phrase only once.

| Prop        | Type               | Default   | Description                                                                                                    |
| ----------- | ------------------ | --------- | -------------------------------------------------------------------------------------------------------------- |
| `text`      | `String`           |           | The text to split                                                                                              |
| `element`   | `SplitTextElement` | `Span`    | Root element, lumen-react's `as`: `Div`, `H1` to `H6`, `P`, or `Span`                                          |
| `by`        | `SplitTextBy`      | `Word`    | `Word`, `Char` (grapheme clusters), or `Line` (words animate individually; line grouping needs browser layout) |
| `trigger`   | `SplitTextTrigger` | `Visible` | `Visible`, `Load` (CSS on first paint), or `None` (an ancestor reveal drives it)                               |
| `duration`  | `MotionDuration`   | `Slow`    | Transition length of each item                                                                                 |
| `offset`    | `Option<u32>`      | `0`       | First stagger index, to continue a sequence across runs                                                        |
| `stagger`   | `Option<u32>`      | `40`      | Milliseconds between items; zero also uses 40                                                                  |
| `max_delay` | `Option<u32>`      | `None`    | Longest wait before the last item starts; long runs shorten the step                                           |
| `style`     | `Option<String>`   |           | Inline style; the stagger is appended                                                                          |

```rust
rsx! {
    SplitText {
        element: SplitTextElement::H2,
        by: SplitTextBy::Char,
        trigger: SplitTextTrigger::Load,
        text: "Ship interfaces that feel alive",
    }
}
```

Renderer notes: `Load` animates with CSS wherever the renderer runs CSS animations. `Visible`
reveals like `ScrollReveal` on the web and desktop and shows without animation on Native and under
reduced motion. Only breaking whitespace splits words; no-break spaces stay inside a word.

## AnimatedNumber

A number that counts from `from` to `value` when it scrolls into view. Assistive technology reads
the final value once.

| Prop               | Type             | Default | Description                                          |
| ------------------ | ---------------- | ------- | ---------------------------------------------------- |
| `value`            | `f64`            |         | The final value                                      |
| `from`             | `f64`            | `0`     | The value the count starts from                      |
| `decimals`         | `u32`            | `0`     | Fraction digits, clamped to 0..=20                   |
| `locale`           | `Option<String>` | en-US   | BCP 47 locale for separators                         |
| `prefix`, `suffix` | `String`         | `""`    | Text around the number                               |
| `duration`         | `MotionDuration` | `Slow`  | Count length, using the token's default milliseconds |

```rust
let mut revenue = use_signal(|| 12_480.0);

rsx! {
    AnimatedNumber { value: revenue(), prefix: "$", duration: MotionDuration::Entrance }
    Button { onclick: move |_| revenue += 1_250.0, "Record a sale" }
}
```

Renderer notes: the first render shows the final value. On the web and desktop it resets to `from`
after mount and counts up with an ease-out curve on its first `onvisible` event, stepping every
16 ms with portable timers; a new `value` counts again. On Native, under reduced motion, and
without `IntersectionObserver`, it keeps the final value. Numbers are formatted like
`Intl.NumberFormat`, including half-away-from-zero rounding, with a built-in separator table for
common locales (English, Hindi and en-IN grouping, German, Spanish, French, Italian, Dutch,
Portuguese, Nordic, Slavic, Hebrew, Arabic, and more); other locales fall back to en-US, and native
digit systems are not used.

## Backdrop

A decorative pattern behind a section's content.

| Prop        | Type                | Default  | Description                         |
| ----------- | ------------------- | -------- | ----------------------------------- |
| `variant`   | `BackdropVariant`   | `Aurora` | `Aurora`, `Dots`, `Grid`, or `Rays` |
| `tone`      | `BackdropTone`      | `Brand`  | `Accent`, `Brand`, or `Neutral`     |
| `intensity` | `BackdropIntensity` | `Medium` | `Subtle`, `Medium`, or `Strong`     |

```rust
rsx! {
    Backdrop { variant: BackdropVariant::Grid, tone: BackdropTone::Accent,
        div { style: "padding: 32px;", "Build once, ship everywhere." }
    }
}
```

Renderer notes: identical on every renderer.

## Graphic

A decorative frame around an icon or mark.

| Prop      | Type             | Default | Description                                                             |
| --------- | ---------------- | ------- | ----------------------------------------------------------------------- |
| `label`   | `Option<String>` |         | Accessible name; with it the graphic is `role="img"`, without it hidden |
| `variant` | `GraphicVariant` | `Orbit` | `Glow`, `Grid`, or `Orbit`                                              |
| `tone`    | `GraphicTone`    | `Brand` | `Accent`, `Brand`, or `Neutral`                                         |
| `size`    | `GraphicSize`    | `Md`    | `Sm`, `Md`, or `Lg`                                                     |

```rust
rsx! {
    Graphic { label: "Lumen", variant: GraphicVariant::Glow,
        Icon { name: "sparkles" }
    }
}
```

Renderer notes: identical on every renderer.

## AnimatedLogo

A wrapper that animates a logo mark in with CSS.

| Prop        | Type                    | Default  | Description            |
| ----------- | ----------------------- | -------- | ---------------------- |
| `animation` | `AnimatedLogoAnimation` | `Reveal` | `Reveal` or `Sequence` |

```rust
rsx! {
    // The canonical Lumen mark: copy apps/docs/public/icon.svg instead of redrawing it.
    AnimatedLogo { animation: AnimatedLogoAnimation::Sequence, aria_label: "Lumen UI", role: "img",
        svg { "aria-hidden": "true", view_box: "0 0 64 64", width: "32", height: "32",
            rect { "data-ui-logo-pop": "", width: "64", height: "64", rx: "14", fill: "#0f172a" }
            path {
                "data-ui-logo-draw": "",
                "pathLength": "100",
                style: "--ui-logo-delay: 300ms;",
                d: "M15 16V47H24 M33 28V40C33 46 36.5 49 42 49S51 46 51 40V28",
                fill: "none",
                stroke: "#f8fafc",
                stroke_width: "6.5",
                stroke_linecap: "round",
                stroke_linejoin: "round",
            }
            circle { "data-ui-logo-pop": "", style: "--ui-logo-delay: 700ms;", cx: "51", cy: "16", r: "4", fill: "#f59e0b" }
        }
    }
}
```

Renderer notes: lumen-react renders the same static wrapper and animates it with CSS. The Rive
runtime is a separate, opt-in `@santi020k/lumen-core/rive` entry that this component does not use,
so nothing is lost on Dioxus; Rust cannot run Rive files, so pass a static SVG mark.

## AnimatedPortrait

**Deprecated since 7.1.** Compose `Image` with `Badge`. AnimatedPortrait works for the rest of Lumen 7.

The animated portrait frame used on profile and hero sections.

```rust
rsx! {
    AnimatedPortrait { style: "max-width: 240px;",
        img { alt: "Santiago Molina", src: "/portrait.jpg" }
    }
}
```

Renderer notes: like lumen-react, it is a wrapper whose CSS entrance stops under reduced motion;
compose the image and decorative parts as children. Its Tailwind utility classes need the
consumer's Tailwind build.

## Illustration

Line artwork for empty, success, error, and offline states, drawn from Lumen's graphics catalog.

| Prop      | Type                  | Default | Description                                                             |
| --------- | --------------------- | ------- | ----------------------------------------------------------------------- |
| `variant` | `IllustrationVariant` | `Empty` | `Empty`, `Success`, `Error`, or `Offline`                               |
| `tone`    | `IllustrationTone`    | `Auto`  | `Accent`, `Auto` (the artwork's own tone), `Brand`, or `Neutral`        |
| `size`    | `IllustrationSize`    | `Md`    | `Sm`, `Md`, or `Lg`                                                     |
| `label`   | `Option<String>`      |         | Accessible name; with it the artwork is `role="img"`, without it hidden |

```rust
rsx! {
    Illustration { variant: IllustrationVariant::Success, label: "Published" }
}
```

Renderer notes: identical on every renderer. The artwork is generated from
`graphics/lumen.graphics.json` by `scripts/generate-dioxus-motion-illustrations.mjs`.
