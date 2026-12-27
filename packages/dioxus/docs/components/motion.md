# Motion components

<!-- cspell:words crossorigin fetchpriority onvisible srcset -->

Dots, a motion toggle, reveals, effects, marquee, scroll motion, text motion, animated numbers, and
brand decoration. Most of Lumen's motion is CSS-driven: these components render the same classes,
data attributes, and custom properties as `@santi020k/lumen-react`, and the shared stylesheet
animates them. Dot canvases use the same code as the
other Lumen adapters, which the crate embeds. Every example below compiles as a test and appears on
the Lumen documentation site.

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

| Prop          | Type              | Default   | Description                                                     |
| ------------- | ----------------- | --------- | --------------------------------------------------------------- |
| `backdrop`    | `bool`            | `false`   | Fills the parent behind its content instead of wrapping its own |
| `calm`        | `bool`            | `true`    | Keeps dots away from text and pictures                          |
| `density`     | `DotDensity`      | `Medium`  | `Low`, `Medium`, or `High`                                      |
| `interactive` | `bool`            | `true`    | The pointer pushes dots, and a click sends a ripple             |
| `speed`       | `f64`             | `1.0`     | Playback rate from 0.25 to 2 in browsers and webviews           |
| `pattern`     | `DotFieldPattern` | `Lattice` | `Lattice`, `Knot`, `Orbit`, or `Wave` in browsers and webviews  |
| `tone`        | `DotTone`         | `Brand`   | `Brand`, `Accent`, or `Neutral`                                 |
| `children`    | `Element`         |           | Content placed over the dots                                    |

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

## DotBorder

Lights a dotted perimeter around content on hover and keyboard focus. Wrap a single action. Its normal focus ring stays visible.

```rust
rsx! {
    DotBorder { "Explore" }
}
```

## DotBurst

Sends a brief spray of dots from an action when activated. Wrap an action for immediate feedback. For async work, use DotStatus to report the outcome.

```rust
rsx! {
    DotBurst { "Explore" }
}
```

## DotConstellation

Groups links or buttons into an interactive map of connected dots. Pass named buttons or links with data-dot-group. Filter with hidden and keep the labels as a list fallback.

```rust
rsx! {
    DotConstellation { a { href: "#web", "data-dot-group": "Web", "Web" } }
}
```

## DotDrawing

Turns a pointer or keyboard sketch into dots and exportable SVG path data. Use arrows to move, Space to toggle a point and Delete to clear. Listen for ui:dot-drawing-change.

- `label` Name the drawing area and provide keyboard instructions.
- `value` Pairs of base-36 column and row digits. Listen for ui:dot-drawing-change for the new value and SVG path.

```rust
rsx! {
    DotDrawing { label: "Sketch", value: "33445566778899" }
}
```

## DotScroll

Moves dots between SVG outlines as the page scrolls. Use when the reading position controls the shape. Use DotMorph for a single changing icon.

- `paths` SVG outlines in a 100 by 100 view box, separated by a vertical bar.
- `progress` Set a position from 0 to 1, or omit it to follow the viewport.

```rust
rsx! {
    DotScroll { paths: "M10 20H90V80H10ZM10 35H90M32 35V80M42 68L55 50L64 59L78 43|M31 7H69Q74 7 74 12V88Q74 93 69 93H31Q26 93 26 88V12Q26 7 31 7ZM40 14H60M42 86H58" }
}
```

## DotCounter

Displays a number that reforms from dots when its value changes. Keep the same root mounted and update value for a running count. Use AnimatedNumber for ordinary digits.

- `value` Number to display.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotCounter { value: 280 }
}
```

## DotDissolve

Scatters a surface into dots on hover or focus and restores it on exit. Wrap an illustration or preview. Keep interactive labels outside the dissolving surface.

- `phase` Change the key to replay the effect.

```rust
rsx! {
    DotDissolve { "Explore" }
}
```

## DotMagnet

Pulls dotted lettering toward the pointer and scatters it on press. Use on short playful words. Drag or tap to scatter the dots and release to see them return.

- `text` Short text to draw.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotMagnet { text: "Lumen" }
}
```

## DotPageTransition

Moves dots between the outgoing and incoming page titles. Pass the previous short title as from and the destination as text. Update text on a persistent root for in-place changes.

- `text` Short text to draw.
- `from` Title shown before the new word assembles.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotPageTransition { text: "Guides", from: "Docs" }
}
```

## DotPoster

Draws a repeatable composition of flowing dot ribbons from a seed. Use a stable article slug or project key. The same seed preserves the composition across visits.

- `seed` Stable key for the composition.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotPoster { seed: "Aurora" }
}
```

## DotReadingProgress

Lights up a row of dots as the reader moves through a document. Place in a sticky header. Pass the article ID as target or omit it for the whole page.

- `target` ID of the article to track.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotReadingProgress {  }
}
```

## DotReveal

Assembles visible content through a field of expanding dots. Wrap a live preview or an image. Change phase to replay the reveal after an update.

- `phase` Change the key to replay the effect.

```rust
rsx! {
    DotReveal { "Explore" }
}
```

## DotScramble

Resolves a shuffled grid of dotted letters into a readable word. Use for a short title. The actual text stays selectable throughout.

- `text` Short text to draw.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotScramble { text: "Hello" }
}
```

## DotTicker

Loops a dotted line of text across the available width. Pair with MotionToggle. Hover to pause or use reduced motion for a still line.

- `text` Short text to draw.
- `speed` Motion multiplier from 0.25 to 2.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotTicker { text: "Design · Build · Share ·" }
}
```

## DotTypography

Draws responsive multiline headings in dots using the surrounding font. Use a heading as the parent. Constrain the measure for automatic wrapping or insert a line break.

- `text` Short text to draw.
- `tone` Theme color of the dots.

```rust
rsx! {
    DotTypography { text: "Hello world" }
}
```

## DotScene

Combines multiple particle layers on one responsive canvas. Supply a scenes array and up to three background layers in config. Set `paused` to freeze playback.

```rust
rsx! {
    DotScene { paused: true }
}
```

## DotSequence

Moves particles between a sequence of shapes, words and images. Use scenes with playback set to loop, once, reverse or ping-pong. Set `position` from 0 to 1 to seek all scenes and layers together.

```rust
rsx! {
    DotSequence { position: 0.5 }
}
```

## DotGeometry

Projects rotating three-dimensional shapes into dots. Set pattern to torus, sphere, helix, terrain or galaxy.

```rust
rsx! {
    DotGeometry { }
}
```

## DotAudio

Paints a particle wave from audio levels. Supply levels between zero and one and seconds equal to the recording length.

```rust
rsx! {
    DotAudio { }
}
```

## DotPhysics

Moves particles in response to pointer forces. Choose ripple, magnet, repel, explode, swirl or attract with gesture.

```rust
rsx! {
    DotPhysics { }
}
```

## DotIllustration

Draws a reusable dotted illustration. Choose dashboard, phone, code, book, palette or layers with pattern.

```rust
rsx! {
    DotIllustration { }
}
```

## DotGradient

Blends color stops through a moving dot field. Give colors an array of two to six hexadecimal colors.

```rust
rsx! {
    DotGradient { }
}
```

## DotSignature

Captures handwriting as a dotted trace. Draw with a pointer or provide text in config. Delete clears the trace.

```rust
rsx! {
    DotSignature { }
}
```

## AnimationTimeline

Arranges draggable scenes along a playback range. Use data-scene on numbered buttons. Alt and the arrow keys request a move.

```rust
rsx! {
    AnimationTimeline { "Editor" }
}
```

## KeyframeEditor

Positions the playback position among property keyframes. Supply a range and buttons for the saved property values.

```rust
rsx! {
    KeyframeEditor { "Editor" }
}
```

## GradientEditor

Previews a gradient from editable color stops. Place labeled color pickers inside to update the live preview.

```rust
rsx! {
    GradientEditor { "Editor" }
}
```

## CanvasToolbar

Groups canvas actions with arrow key navigation. Give each action a name and use Home or End to move between actions.

```rust
rsx! {
    CanvasToolbar { "Editor" }
}
```

## PresetGallery

Filters a collection of selectable visual presets. Use a search input followed by buttons marked with data-preset.

```rust
rsx! {
    PresetGallery { "Editor" }
}
```

## DotSpectrum

Draws a flowing ribbon of dots in a gradient of theme colors. Place this decorative wave away from reading text. DotField supports a quiet zone behind content.

- `speed` Motion multiplier, from 0.25 to 2.

```rust
rsx! {
    DotSpectrum { speed: 1.5 }
}
```

## DotTrail

Traces an SVG path with a stream of fading dots. Give a route in a 100 by 100 view box. Use DotCursor for free pointer movement.

- `path` SVG path in a 100 by 100 view box.

```rust
rsx! {
    DotTrail { path: "M4 73C19 73 17 15 40 24S56 94 78 52L96 19" }
}
```

## DotTransition

Reveals updated content through an expanding pattern of dots. Keep the wrapper mounted while changing its children. Use MotionGroup for list reordering.

- `phase` Change this key to reveal the current content. Text and child changes also trigger a reveal.
- `liquid` Reveals through the liquid effect instead of the dot pattern and sets `data-ui-liquid="true"`. Off by default. Dioxus Native shows the content without a canvas either way.

```rust
rsx! {
    DotTransition { "Explore" }
}
```

## DotCursor

Wrap a region to trace mouse or pen motion in its `tone`. The native cursor stays visible.
Touch, reduced motion and Dioxus Native leave the children unchanged.

```rust
rsx! {
    DotCursor { tone: DotTone::Accent, p { "Move here" } }
}
```

## DotMorph

Pass a filled SVG `path` and an accessible `label`. Update both when the mark changes.
The default `view_box` is `0 0 24 24`. In browsers, the same dots move between shapes.
Set `count` (default 640), `tone`, or `interactive` as for `DotShape`.

```rust
rsx! {
    DotMorph { label: "Diamond", path: "M12 1 23 12 12 23 1 12Z" }
}
```

## DotText

Use short, selectable `text` with a `Sweep` (default) or `Rise` reveal.
The optional `count`, `interactive`, and `tone` work as for `DotShape`.

```rust
rsx! {
    DotText { text: "Hello", reveal: DotTextReveal::Rise }
}
```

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

## DotImage

A picture that arrives as loose dots and settles into the photo. It can also stay in dots, in its
own colors or in one theme color. The `<img>` stays in the page for assistive technology.

| Prop            | Type              | Default   | Description                                                             |
| --------------- | ----------------- | --------- | ----------------------------------------------------------------------- |
| `src`           | `String`          |           | Image URL                                                               |
| `alt`           | `String`          |           | Describes the picture. Use an empty string when it is decoration        |
| `variant`       | `DotImageVariant` | `Photo`   | `Photo` settles, `Dots` keeps its colors, `Theme` uses the `tone`       |
| `tone`          | `DotTone`         | `Brand`   | Color of the `Theme` dots                                               |
| `interactive`   | `bool`            | `true`    | The pointer pulls the dots apart around it                              |
| `width`         | `Option<String>`  |           | Intrinsic width, so the page keeps the space                            |
| `height`        | `Option<String>`  |           | Intrinsic height                                                        |
| `loading`       | `ImageLoading`    | `Lazy`    | `Lazy` or `Eager`                                                       |
| `decoding`      | `String`          | `"async"` | `decoding` attribute                                                    |
| `fetchpriority` | `Option<String>`  |           | `fetchpriority` attribute, such as `high`                               |
| `srcset`        | `Option<String>`  |           | `srcset` attribute                                                      |
| `sizes`         | `Option<String>`  |           | `sizes` attribute                                                       |
| `crossorigin`   | `Option<String>`  |           | Needed for a picture from another origin, which must also allow reading |

```rust
rsx! {
    DotImage { alt: "Boats in the harbor", height: "800", src: "/images/harbor.jpg", width: "1200" }
}
```

Renderer notes: the dots need a browser or webview that can read the picture's colors. Otherwise, as
on Dioxus Native, the picture shows as it is in every variant.

## DotProgress

A goal that fills with dots. The dots of a pending amount stay loose above the level.

| Prop          | Type             | Default | Description                                                             |
| ------------- | ---------------- | ------- | ----------------------------------------------------------------------- |
| `label`       | `Option<String>` |         | Names what is filling up                                                |
| `value`       | `f64`            | `0`     | Current amount, clamped to `0..=max`                                    |
| `max`         | `f64`            | `100`   | Maximum amount                                                          |
| `pending`     | `f64`            | `0`     | Amount on its way. It never passes what is left                         |
| `value_label` | `Option<String>` |         | Spoken value. Defaults to the percentage                                |
| `count`       | `Option<u32>`    |         | Exact number of dots, clamped to 40..=5000. 0 uses the default          |
| `tone`        | `DotTone`        | `Brand` | `Brand`, `Accent`, or `Neutral`                                         |
| `children`    | `Element`        |         | One inline `svg` to fill instead of the circle                          |
| `style`       | `Option<String>` |         | Inline style. `--ui-dot-progress-size` sets the width, 18rem by default |

```rust
let mut saved = use_signal(|| 620.0);

rsx! {
    DotProgress {
        label: "Trip savings",
        max: 1000.0,
        pending: 80.0,
        value: saved(),
        value_label: "€{saved} of €1000, €80 on the way",
    }
    Button { onclick: move |_| saved += 40.0, "Save €40" }
}
```

Renderer notes: without a canvas a CSS mask shows the level. Dioxus Native draws no masks, so there
the default circle fills with a gradient, and an `svg` of your own shows without a level. Add the
amount as text next to it.

## DotGlobe

A globe of dots with routes. Done routes are settled lines, and planned ones flow. Places are
country ids, as in `WorldMap`, or coordinates.

| Prop             | Type                    | Default | Description                                              |
| ---------------- | ----------------------- | ------- | -------------------------------------------------------- |
| `label`          | `String`                |         | Names the globe                                          |
| `routes`         | `Vec<DotGlobeRoute>`    |         | Up to 300 routes. Unknown places are left out            |
| `selected`       | `Option<String>`        |         | Id of the route to turn to, such as `CO-JP`              |
| `interactive`    | `bool`                  | `true`  | People can drag the globe or turn it with the arrow keys |
| `tone`           | `DotTone`               | `Brand` | Color of the done routes                                 |
| `country_labels` | `Vec<(String, String)>` |         | Country names by id, for other languages                 |
| `labels`         | `DotGlobeLabels`        |         | Copy for the routes and their status                     |

Build a route with `DotGlobeRoute::new(from, to)` and `with_status`, `with_label`, or `with_id`. For
a coordinate use `DotGlobePlace::at(latitude, longitude)` or
`DotGlobePlace::named("Oslo", 59.9, 10.8)`.

```rust
let mut selected = use_signal(|| "CO-JP".to_string());

rsx! {
    DotGlobe {
        label: "Trips this year",
        routes: vec![
            DotGlobeRoute::new("CO", "ES").with_status(DotGlobeRouteStatus::Done),
            DotGlobeRoute::new("CO", "JP"),
        ],
        selected: selected(),
    }
    Button { onclick: move |_| selected.set("CO-ES".to_string()), "Show Spain" }
}
```

Renderer notes: the globe needs a browser or webview. Assistive technology reads the routes as a
list, and Dioxus Native shows that list instead of the globe.

## DotFlow

Where an amount comes from and where it goes, as one stream of dots. A pending amount stays loose.
Both sides are lists, so the figures don't depend on the drawing.

| Prop            | Type               | Default     | Description                                     |
| --------------- | ------------------ | ----------- | ----------------------------------------------- |
| `label`         | `String`           |             | Names the whole flow                            |
| `from`          | `Vec<DotFlowItem>` |             | Up to 24 amounts that come in                   |
| `to`            | `Vec<DotFlowItem>` |             | Up to 24 amounts that go out                    |
| `from_label`    | `String`           | `"From"`    | Names the list of incoming amounts              |
| `to_label`      | `String`           | `"To"`      | Names the list of outgoing amounts              |
| `pending_label` | `String`           | `"Pending"` | Shown under an amount that hasn't moved         |
| `interactive`   | `bool`             | `true`      | People can choose a target to follow its stream |
| `unit`          | `Option<f64>`      |             | Value of one dot. Without it, the total decides |
| `tone`          | `DotTone`          | `Brand`     | Color of the settled dots                       |

Build an amount with `DotFlowItem::new(label, value)` and `with_value_label`, `with_status`, or
`with_id`. Amounts without a label or above zero are left out.

```rust
rsx! {
    DotFlow {
        label: "Budget for July",
        from: vec![
            DotFlowItem::new("Salary", 3200.0).with_value_label("€3,200"),
            DotFlowItem::new("Refund", 140.0)
                .with_status(DotFlowStatus::Pending)
                .with_value_label("€140"),
        ],
        to: vec![
            DotFlowItem::new("Rent", 1100.0).with_value_label("€1,100"),
            DotFlowItem::new("Food", 640.0).with_value_label("€640"),
            DotFlowItem::new("Savings", 1600.0).with_value_label("€1,600"),
        ],
    }
}
```

Renderer notes: the stream needs a browser or webview. Dioxus Native shows both lists beside a CSS
lattice, and its targets are text instead of buttons.

## DotChart

One dot for each item, gathered by any of the items' fields. A new `group_by` sends the same dots to
their new groups, so people can follow who moved where.

| Prop            | Type                | Default     | Description                                                |
| --------------- | ------------------- | ----------- | ---------------------------------------------------------- |
| `label`         | `String`            |             | Names the chart                                            |
| `data`          | `Vec<DotChartItem>` |             | One dot for each item, up to 2,000                         |
| `group_by`      | `Option<String>`    |             | Field that gathers the dots. Without it there is one group |
| `color_by`      | `Option<String>`    |             | Field that picks each dot's color and shape                |
| `other_label`   | `String`            | `"Other"`   | Group for the items without the field                      |
| `pending_label` | `String`            | `"Pending"` | Explains the loose dots in the legend                      |
| `total_label`   | `String`            | `"Total"`   | Name of the single group                                   |
| `tone`          | `DotTone`           | `Brand`     | Main color. The second one is the accent, or the brand     |
| `children`      | `Element`           |             | Content after the legend, such as a `figcaption`           |

Build an item with `DotChartItem::new()` and `with_field(name, value)`, `with_label` for the text
under the pointer, or `with_pending(true)`. Only the fields that `group_by` and `color_by` name, the
labels and the pending state reach the page.

```rust
let mut group_by = use_signal(|| "city");
let guest = |name: &str, city: &str, answer: &str| {
    DotChartItem::new()
        .with_label(name)
        .with_field("city", city)
        .with_field("answer", answer)
};

rsx! {
    DotChart {
        label: "Guests",
        color_by: "answer",
        data: vec![
            guest("Ana", "Bogotá", "Yes"),
            guest("Luis", "Lima", "No"),
            guest("Eva", "Lima", "Yes"),
            guest("Tom", "Quito", "Maybe").with_pending(true),
        ],
        group_by: group_by(),
    }
    Button { onclick: move |_| group_by.set("answer"), "Group by answer" }
}
```

Renderer notes: the moving dots need a browser or webview. Dioxus Native shows each group's count and
name under a disc of dots sized by CSS. Blitz skips that disc for groups of more than about 350
items.

## DotWave

An audio player whose wave is dots. The part you have heard is settled.

| Prop       | Type             | Default    | Description                                                                    |
| ---------- | ---------------- | ---------- | ------------------------------------------------------------------------------ |
| `label`    | `String`         |            | Names the sound                                                                |
| `src`      | `String`         |            | Sound URL                                                                      |
| `duration` | `f64`            | `0`        | Length in seconds, to show it before the sound has loaded                      |
| `peaks`    | `Vec<f64>`       |            | Loudness from 0 to 1. Without it the browser downloads the sound to measure it |
| `preload`  | `DotWavePreload` | `Metadata` | `Auto`, `Metadata`, or `None`                                                  |
| `tone`     | `DotTone`        | `Brand`    | `Brand`, `Accent`, or `Neutral`                                                |
| `labels`   | `DotWaveLabels`  |            | Copy for the button and the position control                                   |

```rust
rsx! {
    DotWave {
        duration: 42.0,
        label: "Rain in the old town",
        peaks: vec![0.1, 0.4, 0.7, 0.5, 0.9, 0.6, 0.3, 0.2],
        src: "/audio/rain.mp3",
    }
}
```

Offer a transcript next to a sound with speech.

Renderer notes: the player needs a browser or webview, where it drives an `<audio>` element. Dioxus
Native has no audio element, so it shows the controls disabled.

## Thread

A decorative line from one element to another, such as from an action to its result. Put the two
elements and the thread in one positioned container. The line is hidden from assistive technology,
so presses and focus stay with the connected controls.

| Prop      | Type            | Default  | Description                                                      |
| --------- | --------------- | -------- | ---------------------------------------------------------------- |
| `from`    | `String`        | required | Id of the element where the line starts                          |
| `to`      | `String`        | required | Id of the element where the line ends                            |
| `variant` | `ThreadVariant` | `Solid`  | `Solid`, `Dotted`, `Dashed`, or `Glow`                           |
| `motion`  | `ThreadMotion`  | `Pulse`  | `Pulse` on a click of the source, `Flow` continuously, or `None` |

```rust
let mut favorites = use_signal(|| 0);

rsx! {
    div { style: "position: relative; display: flex; gap: 96px; align-items: center;",
        Button { id: "save", onclick: move |_| favorites += 1, "Save" }
        Badge { id: "saved", role: "status", "Favorites {favorites}" }
        Thread { from: "save", to: "saved" }
    }
}
```

Use the ids of elements in the same document, and keep both ends visible while the thread is shown.

Renderer notes: browsers and webviews draw the line as an SVG after mount and redraw it when the
layout changes. Dioxus Native runs no script and shows no line. Describe the connection in text
when it matters.

## VoiceRecorder

Records a short voice note when someone presses its record button, previews it as a `DotWave`, and
submits it with the form as a trimmed WAV file through a native file input named `name`.

| Prop          | Type                            | Default                                            | Description                                               |
| ------------- | ------------------------------- | -------------------------------------------------- | --------------------------------------------------------- |
| `name`        | `String`                        |                                                    | Form field name of the recorded file                      |
| `label`       | `String`                        |                                                    | Names the recorder                                        |
| `max_seconds` | `Option<f64>`                   |                                                    | Maximum duration, 120 seconds by default and at most 300  |
| `disabled`    | `bool`                          | `false`                                            | Turns the recorder off                                    |
| `fallback`    | `Option<String>`                | `"Recording unavailable. Type a message instead."` | Shown before activation or in unsupported environments    |
| `labels`      | `Option<Vec<(String, String)>>` |                                                    | Copy for the controls as key and text, in the given order |

Each change dispatches `ui:voice-recorder-change` on the root, with `{ file, duration, peaks }` in
`detail`. `file` is `null` after the recording is cleared.

```rust
rsx! {
    form { action: "/messages", enctype: "multipart/form-data", method: "post",
        Label { r#for: "message", "Message" }
        Textarea { id: "message", name: "message" }
        VoiceRecorder {
            label: "Voice note",
            max_seconds: 60.0,
            name: "voice",
        }
        Button { r#type: "submit", "Send" }
    }
}
```

Keep a text field next to it, so people who can't or won't record can still answer.

Renderer notes: recording needs a browser or webview with microphone access, and nothing records
until the record button is pressed. Dioxus Native and server rendering show the fallback text.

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
