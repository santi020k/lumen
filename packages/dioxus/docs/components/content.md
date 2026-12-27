# Content

Text, conversation, code, media, formatting, scheduling, QR codes, testimonials, and secret values.
Every component renders the same elements, classes, ARIA, and data attributes as
`@santi020k/lumen-react`, so Lumen's stylesheet styles it, and its interactions run in Rust.

Shared renderer notes:

- Components that own their behavior (`Code` blocks, copy buttons, `SecretValue`) mark their root
  with `data-ui-owner="dioxus"` where lumen-react writes `"react"`. The attribute only tells
  Lumen's web runtime to leave the element alone.
- Copy actions write to `navigator.clipboard` through `dioxus::document::eval` on the web and
  desktop. Dioxus Native has no JavaScript, so a copy reports the error state there unless you pass
  `on_copy`: a callback that receives the text, writes it with a platform clipboard crate, and
  returns whether it succeeded.
- `dioxus::prelude` also exports a `Code` type (keyboard codes). When both preludes are glob
  imported, write the component as `lumen_dioxus::Code`.
- `FormattedNumber` and percentages in `ImageComparison` and `MediaViewport` use the default
  `locale-data` feature for localized readings on every renderer. Without it, numbers use English.
  `FormattedDate` always uses English and UTC.
- Dioxus Native delivers mouse, keyboard, and input events, but not `onmounted`, pointer, resize,
  or image load events. Drags use mouse events there and fall back to a fixed `drag_extent`, and
  focus moves only on the web and desktop.

## Agenda

A day or event agenda: a header and a list of timed items.

```rust
rsx! {
    Agenda { aria_label: "Today",
        header { "Tuesday" }
        ol {
            li { "09:00 Standup" }
            li { "14:00 Design review" }
        }
    }
}
```

| Prop       | Type      | Default | Notes                           |
| ---------- | --------- | ------- | ------------------------------- |
| `glass`    | `Glass`   | `Off`   | Glass intensity.                |
| `children` | `Element` |         | A `header` and an `ol` or `ul`. |

Renders identically on every renderer.

## Attachment

A file chip: an `<article>`, or a link when `href` is set.

```rust
rsx! {
    Attachment { href: "/files/report.pdf", "report.pdf" }
}
```

| Prop    | Type             | Default | Notes                                       |
| ------- | ---------------- | ------- | ------------------------------------------- |
| `href`  | `Option<String>` | none    | Renders an `<a>` instead of an `<article>`. |
| `glass` | `Glass`          | `Off`   | Glass intensity.                            |

Renders identically on every renderer.

## AttachmentList

A list of attachments.

```rust
rsx! {
    AttachmentList { aria_label: "Files",
        li { Attachment { "report.pdf" } }
        li { Attachment { "diagram.png" } }
    }
}
```

| Prop       | Type      | Default | Notes          |
| ---------- | --------- | ------- | -------------- |
| `children` | `Element` |         | `li` elements. |

Renders identically on every renderer.

## AttachmentPreview

An image preview with loading, error, and unavailable states.

```rust
rsx! {
    AttachmentPreview {
        alt: "Architecture diagram",
        src: "/files/diagram.png",
        caption: rsx! { "diagram.png" },
        actions: rsx! { Button { size: ButtonSize::Sm, variant: ButtonVariant::Outline, "Download" } },
    }
}
```

| Prop                 | Type                                           | Default | Notes                                                      |
| -------------------- | ---------------------------------------------- | ------- | ---------------------------------------------------------- |
| `alt`                | `String`                                       |         | Alternative text.                                          |
| `src`                | `Option<String>`                               | none    | Image URL. Missing or blank shows the unavailable message. |
| `content_type`       | `Option<String>`                               | none    | Non-image MIME types show the unavailable message.         |
| `state`              | `Option<AttachmentPreviewState>`               | none    | Forces `Loading`, `Error`, or `Unavailable`.               |
| `labels`             | `AttachmentPreviewLabels`                      | English | Status messages.                                           |
| `retry_key`          | `Option<String>`                               | none    | Change it to retry a failed image.                         |
| `on_state_change`    | `Option<EventHandler<AttachmentPreviewState>>` | none    | Called when the state changes.                             |
| `caption`, `actions` | `Option<Element>`                              | none    | Caption and action row.                                    |

A failed image load switches to the error state on the web and desktop. Dioxus Native does not
report image errors, so set `state` yourself there.

## Bubble

A chat bubble.

```rust
rsx! {
    Bubble { from: MessageFrom::User, "Can you summarize the release?" }
}
```

| Prop    | Type          | Default     | Notes                            |
| ------- | ------------- | ----------- | -------------------------------- |
| `from`  | `MessageFrom` | `Assistant` | `User` aligns to the inline end. |
| `glass` | `Glass`       | `Off`       | Glass intensity.                 |

Renders identically on every renderer.

## Code

Inline code, or a highlighted code block with a header and a copy button.

```rust
rsx! {
    lumen_dioxus::Code {
        variant: CodeVariant::Block,
        language: "ts",
        label: "theme.ts",
        copy: true,
        code: "const theme = 'paper'",
    }
}
```

| Prop                                                      | Type                             | Default   | Notes                                                                |
| --------------------------------------------------------- | -------------------------------- | --------- | -------------------------------------------------------------------- |
| `variant`                                                 | `CodeVariant`                    | `Inline`  | `Block` renders a `<figure>` with a `<pre>`.                         |
| `code`                                                    | `Option<String>`                 | none      | Source text. Blocks highlight it; otherwise `children` render as is. |
| `language`                                                | `Option<String>`                 | none      | Highlighting language, also shown in the header.                     |
| `label`                                                   | `Option<String>`                 | none      | Header text, such as a file name.                                    |
| `copy`                                                    | `bool`                           | `false`   | Adds a copy button.                                                  |
| `appearance`                                              | `CodeAppearance`                 | `Default` | `Editorial` shows a code symbol and a labelled copy button.          |
| `theme`                                                   | `CodeTheme`                      | `Auto`    | Syntax colors.                                                       |
| `wrap`                                                    | `bool`                           | `false`   | Wraps lines instead of scrolling; drops the focusable region.        |
| `highlighted`                                             | `bool`                           | `false`   | Renders prebuilt highlighted `children`.                             |
| `code_label`, `copy_label`, `copied_label`, `error_label` | `Option<String>`                 | English   | Region and copy names.                                               |
| `recovery_label`                                          | `Option<String>`                 | none      | Shows the code in a read-only text area after a failed copy.         |
| `on_copy`                                                 | `Option<Callback<String, bool>>` | none      | Copies through the app, for Dioxus Native.                           |

Highlighting is a linear-time port of `lumen-core`'s tokenizer (JavaScript and TypeScript, JSON,
Bash, Lua, Markdown, HTML and other markup, SQL, and YAML), so it needs no JavaScript. Without
`code`, the copy button reads the block's text with `document::eval` on the web and desktop.
With `highlighted`, lumen-react adds `role="region"` and `tabindex` to your `pre` after it
mounts; Dioxus leaves your markup as written, so add them yourself.

## CodeTabs

Tabbed code examples, such as one install command per package manager.

```rust
rsx! {
    CodeTabs {
        storage_key: "package-manager",
        items: vec![
            CodeTabsItem::new("cargo", "cargo add lumen-dioxus").language("bash"),
            CodeTabsItem::new("toml", "lumen-dioxus = \"7.1\"").language("toml"),
        ],
    }
}
```

| Prop              | Type                           | Default           | Notes                                                |
| ----------------- | ------------------------------ | ----------------- | ---------------------------------------------------- |
| `items`           | `Vec<CodeTabsItem>`            | empty             | `value`, `label`, `code`, and `language`.            |
| `initial_value`   | `Option<String>`               | first item        | Tab selected first.                                  |
| `storage_key`     | `Option<String>`               | none              | Keeps every `CodeTabs` with the key on the same tab. |
| `aria_label`      | `String`                       | `"Code examples"` | Name of the tab list.                                |
| `copy`            | `bool`                         | `true`            | Copy button in every panel.                          |
| `wrap`            | `bool`                         | `true`            | Wraps long lines.                                    |
| `on_value_change` | `Option<EventHandler<String>>` | none              | Called with the selected value.                      |

Tabs that share a `storage_key` follow each other inside the app on every renderer. On the web and
desktop the choice is also written to `localStorage`; lumen-react also reads it back on load, which
this port does not, because the first render cannot wait for JavaScript.

## CoverImage

A cropped cover image frame for cards and article headers.

```rust
rsx! {
    CoverImage { hover: true, show_bottom_gradient: true,
        Image { alt: "Team at work", src: "/images/team.jpg", radius: ImageRadius::None }
    }
}
```

| Prop                   | Type   | Default | Notes                              |
| ---------------------- | ------ | ------- | ---------------------------------- |
| `hover`                | `bool` | `false` | Zooms slightly on hover.           |
| `show_bottom_gradient` | `bool` | `false` | Adds a gradient for overlaid text. |

Renders identically on every renderer.

## DeviceFrame

A phone, tablet, laptop, or desktop frame around a screenshot or live content.

```rust
rsx! {
    DeviceFrame { device: DeviceFrameDevice::Iphone, tone: DeviceFrameTone::Light,
        Image { alt: "App home screen", src: "/images/app.png", radius: ImageRadius::None }
    }
}
```

| Prop                            | Type                             | Default     | Notes                                                       |
| ------------------------------- | -------------------------------- | ----------- | ----------------------------------------------------------- |
| `device`                        | `DeviceFrameDevice`              | `Laptop`    | Sets the default screen size.                               |
| `orientation`                   | `Option<DeviceFrameOrientation>` | none        | Swaps the sides to match.                                   |
| `tone`                          | `DeviceFrameTone`                | `Dark`      | Hardware finish.                                            |
| `color`                         | `Option<String>`                 | none        | `white`, `black`, or a hex color; anything else is dropped. |
| `screen_width`, `screen_height` | `Option<f64>`                    | device size | 1 to 16384 pixels.                                          |
| `scroll`                        | `bool`                           | `true`      | Lets the screen scroll.                                     |

On the web and desktop the screen measures itself and scales `iframe` content to the device width.
Dioxus Native has no resize events and no iframes.

## Eyebrow

A short kicker above a heading.

```rust
rsx! {
    Eyebrow { "Release notes" }
}
```

Takes `class`, global attributes, and children. Renders identically on every renderer.

## FloatingBadge

A notification badge for a positioned parent. Set `placement` to pin it over a corner.

```rust
rsx! {
    span { style: "position: relative; display: inline-flex;",
        Avatar { fallback: "SM" }
        FloatingBadge { placement: FloatingBadgePlacement::TopEnd, "3" }
    }
}
```

| Prop        | Type                             | Default | Notes                                                             |
| ----------- | -------------------------------- | ------- | ----------------------------------------------------------------- |
| `placement` | `Option<FloatingBadgePlacement>` | `None`  | A corner of the parent. Without it, your layout places the badge. |

Also takes `class`, global attributes, and children. Renders identically on every renderer.

## FormattedDate

A `<time>` element for display dates.

```rust
rsx! {
    FormattedDate { date_time: "2026-12-01", date_style: FormattedDateStyle::Medium }
}
```

| Prop         | Type                             | Default | Notes                                                        |
| ------------ | -------------------------------- | ------- | ------------------------------------------------------------ |
| `date_time`  | `Option<String>`                 | none    | The `datetime` attribute.                                    |
| `date_style` | `Option<FormattedDateStyle>`     | none    | Formats `date_time` instead of rendering children.           |
| `time_style` | `Option<FormattedDateTimeStyle>` | none    | Adds the time of day, in UTC.                                |
| `children`   | `Element`                        |         | Text shown without a style, or when the date does not parse. |

Like lumen-react, it renders its children by default. The styles are a Rust convenience: the text
matches `Intl.DateTimeFormat('en-US', { dateStyle, timeStyle, timeZone: 'UTC' })`. It accepts
`YYYY-MM-DD` and ISO date-times with `Z` or a `±HH:MM` offset; a date-time without an offset is
read as UTC, where JavaScript would use the local time zone.

## FormattedNumber

A display-only number with a machine-readable `<data value>`.

```rust
rsx! {
    FormattedNumber {
        value: 1234,
        format: FormattedNumberFormat::Currency,
        currency: "USD",
        notation: FormattedNumberNotation::Compact,
    }
}
```

| Prop                                                 | Type                             | Default    | Notes                                                 |
| ---------------------------------------------------- | -------------------------------- | ---------- | ----------------------------------------------------- |
| `value`                                              | `FormattedNumberValue`           |            | A number, or a decimal string such as `"2e3"`.        |
| `format`                                             | `FormattedNumberFormat`          | `Decimal`  | `Currency` needs `currency`; `Unit` needs `unit`.     |
| `currency`                                           | `Option<String>`                 | none       | ISO 4217 code.                                        |
| `currency_display`                                   | `FormattedNumberCurrencyDisplay` | `Symbol`   | Symbol, narrow symbol, code, or name.                 |
| `currency_name`                                      | `FormattedNumberCurrencyName`    | `Auto`     | When to read the full currency name.                  |
| `unit`                                               | `Option<String>`                 | none       | An `Intl` unit such as `kilobyte`, or `X-per-Y`.      |
| `unit_display`                                       | `FormattedNumberUnitDisplay`     | `Short`    | Short, narrow, or long.                               |
| `notation`                                           | `FormattedNumberNotation`        | `Standard` | Standard, scientific, engineering, or compact.        |
| `sign_display`                                       | `FormattedNumberSignDisplay`     | `Auto`     | When to show the sign.                                |
| `minimum_fraction_digits`, `maximum_fraction_digits` | `Option<f64>`                    | per style  | Clamped to 0 through 20.                              |
| `locale`                                             | `Option<String>`                 | `en`       | BCP 47 locale, including numbering-system extensions. |
| `fallback`                                           | `String`                         | `"—"`      | Shown for invalid input, in a `<span data-invalid>`.  |

Compact numbers, units, and ambiguous currency symbols add a screen-reader reading, such as
"1.2 thousand US dollars" for "$1.2K". The reading is localized too, and currency ambiguity is
determined from the symbol shown in that locale. Omitted, malformed, oversized, and unsupported
language tags use English. Disabling the default `locale-data` feature keeps English for all
locales. With it, ICU4X and generated CLDR unit patterns provide locale behavior on every
renderer without requiring JavaScript. See the crate README's number-localization notes for
the pinned dependency and generator policy.

## Image

A responsive image with Lumen's fit, radius, and dark-mode treatments. Set `transition_name`
to the same unique value in both views to share the image during a browser view transition.

```rust
rsx! {
    Image { alt: "Product photo", src: "/images/product.jpg", fit: ImageFit::Contain, radius: ImageRadius::Md }
}
```

| Prop                | Type                               | Default | Notes                                  |
| ------------------- | ---------------------------------- | ------- | -------------------------------------- |
| `src`, `alt`        | `String`                           |         | Required.                              |
| `fit`               | `ImageFit`                         | `Cover` | Cover or contain.                      |
| `radius`            | `ImageRadius`                      | `Lg`    | Corner radius.                         |
| `loading`           | `ImageLoading`                     | `Lazy`  | Lazy or eager.                         |
| `invert_on_dark`    | `bool`                             | `false` | Inverts black line art in dark themes. |
| `width`, `height`   | `Option<String>`                   | none    | Intrinsic size attributes.             |
| `onload`, `onerror` | `Option<EventHandler<ImageEvent>>` | none    | Not reported on Dioxus Native.         |

lumen-react's `as` prop, which swaps in another element such as a framework image component, has no
Dioxus equivalent; wrap that component in your own instead.

## ImageComparison

Compares a before and after image with a reveal slider.

```rust
let mut reveal = use_signal(|| 50.0);

rsx! {
    ImageComparison {
        label: "Reveal the edited photo",
        value: reveal(),
        on_value_change: move |value| reveal.set(value),
        before: rsx! { Image { alt: "Original", src: "/images/before.jpg" } },
        after: rsx! { Image { alt: "Edited", src: "/images/after.jpg" } },
    }
}
```

| Prop                          | Type                        | Default               | Notes                                             |
| ----------------------------- | --------------------------- | --------------------- | ------------------------------------------------- |
| `before`, `after`             | `Element`                   |                       | The two images.                                   |
| `label`                       | `String`                    |                       | Name of the slider.                               |
| `before_label`, `after_label` | `String`                    | `"Before"`, `"After"` | Image labels.                                     |
| `value`, `default_value`      | `Option<f64>`, `f64`        | none, `50`            | Position from 0 to 100, rounded to whole steps.   |
| `on_value_change`             | `Option<EventHandler<f64>>` | none                  | Called with the new position.                     |
| `mode`                        | `ImageComparisonMode`       | `Reveal`              | Reveal, side by side, before only, or after only. |
| `fit`                         | `ImageFit`                  | `Cover`               | How the images fill the frame.                    |
| `ratio`                       | `f64`                       | `16 / 9`              | Frame aspect ratio.                               |
| `drag_extent`                 | `f64`                       | `640`                 | Frame width assumed for drags on Dioxus Native.   |

The divider follows the range input, a drag on the frame, and the arrow, Page Up, Page Down, Home,
and End keys on the focused slider. On the web and desktop a drag places the divider under the
pointer; Dioxus Native cannot measure the frame, so a drag moves it by the drag distance over
`drag_extent`. lumen-react restores the position on a form reset; this port does not.

## InstallCommand

A one-line command with a copy button. Pass `managers: true` with package names or arguments
in `command` to let readers choose pnpm, npm, yarn or bun. The default operation is
`InstallOperation::Add`. Use `InstallOperation::Dev` for development dependencies and
`InstallOperation::Exec` for a package runner. The selection is shared within the application
and restored from browser storage where available.

```rust
rsx! {
    InstallCommand { command: "cargo add lumen-dioxus", label: "cargo command" }
}
```

| Prop                                        | Type                             | Default             | Notes                                      |
| ------------------------------------------- | -------------------------------- | ------------------- | ------------------------------------------ |
| `command`                                   | `String`                         |                     | The exact text shown and copied.           |
| `label`                                     | `Option<String>`                 | `"Install command"` | Name of the group and the scroll region.   |
| `prompt`                                    | `String`                         | `"$"`               | Decorative prompt; empty hides it.         |
| `copy_label`, `copied_label`, `error_label` | `Option<String>`                 | English             | Copy names and feedback.                   |
| `on_copy`                                   | `Option<Callback<String, bool>>` | none                | Copies through the app, for Dioxus Native. |

## Item

A list row or tile that lines up media, text, and actions.

```rust
rsx! {
    ul {
        Item { r#as: ItemElement::Li, "Design tokens" }
        Item { r#as: ItemElement::Li, glass: true, "Glass row" }
    }
}
```

| Prop    | Type          | Default | Notes                                 |
| ------- | ------------- | ------- | ------------------------------------- |
| `as`    | `ItemElement` | `Div`   | `Div`, `Article`, `Li`, or `Section`. |
| `glass` | `Glass`       | `Off`   | Glass intensity.                      |

Renders identically on every renderer.

## Kbd

A keyboard key or shortcut.

```rust
rsx! {
    p { "Press " Kbd { "Ctrl" } " + " Kbd { "K" } }
}
```

Takes `class`, global attributes, and children. Renders identically on every renderer.

## Marker

**Deprecated since 7.1.** Use `Badge` with `dot`, or `StatusDot` beside plain text. Marker works for
the rest of Lumen 7.

A small numbered or labelled point, such as a step.

```rust
rsx! {
    Marker { variant: MarkerVariant::Success, "Done" }
}
```

| Prop      | Type            | Default   | Notes                                 |
| --------- | --------------- | --------- | ------------------------------------- |
| `variant` | `MarkerVariant` | `Default` | Default, success, warning, or danger. |

Renders identically on every renderer.

## MediaFilmstrip

An ordered strip of media thumbnails with a heading and a selection status.

```rust
let mut selected = use_signal(|| false);

rsx! {
    MediaFilmstrip { label: "Photos", selection_label: if selected() { "1 selected" } else { "None selected" },
        li {
            MediaThumbnail {
                label: "Photo 1",
                order: 1,
                selected: selected(),
                onclick: move |_| selected.toggle(),
                Image { alt: "", src: "/images/photo-1.jpg", radius: ImageRadius::None }
            }
        }
    }
}
```

| Prop              | Type      | Default | Notes                                   |
| ----------------- | --------- | ------- | --------------------------------------- |
| `label`           | `String`  |         | Region name and heading.                |
| `selection_label` | `String`  |         | Announced status, such as "2 selected". |
| `children`        | `Element` |         | `li` elements with a `MediaThumbnail`.  |

## MediaThumbnail

A selectable thumbnail with a preview, label, order badge, and state. Set `transition_name`
on the thumbnail to share the entire button between browser views, or on its `Image` to
share just the preview.

```rust
rsx! {
    MediaThumbnail { label: "Photo 2", state: MediaThumbnailState::Loading,
        Image { alt: "", src: "/images/photo-2.jpg", radius: ImageRadius::None }
    }
}
```

| Prop          | Type                               | Default                      | Notes                                      |
| ------------- | ---------------------------------- | ---------------------------- | ------------------------------------------ |
| `label`       | `String`                           |                              | Visible name.                              |
| `selected`    | `bool`                             | `false`                      | Sets `aria-pressed`.                       |
| `order`       | `Option<u32>`                      | none                         | Position badge; zero hides it.             |
| `state`       | `MediaThumbnailState`              | `Ready`                      | Loading and error thumbnails are disabled. |
| `state_label` | `Option<String>`                   | `"Loading"`, `"Unavailable"` | State text.                                |
| `media_id`    | `Option<String>`                   | none                         | Written to `data-media-id`.                |
| `onclick`     | `Option<EventHandler<MouseEvent>>` | none                         | Toggle the selection here.                 |

## MediaViewport

A media stage that zooms and pans, with a toolbar.

```rust
let mut view = use_signal(MediaViewportValue::default);

rsx! {
    MediaViewport {
        label: "Product photo",
        value: view(),
        on_value_change: move |next| view.set(next),
        Image { alt: "Product", src: "/images/product.jpg", radius: ImageRadius::None }
    }
}
```

| Prop                     | Type                                               | Default  | Notes                                           |
| ------------------------ | -------------------------------------------------- | -------- | ----------------------------------------------- |
| `label`                  | `String`                                           |          | Names the stage and toolbar.                    |
| `value`, `default_value` | `Option<MediaViewportValue>`, `MediaViewportValue` | fit      | `zoom` from 1; `x` and `y` from -1 to 1.        |
| `on_value_change`        | `Option<EventHandler<MediaViewportValue>>`         | none     | Called with the requested value.                |
| `max_zoom`               | `f64`                                              | `4`      | Clamped to 1 through 16.                        |
| `ratio`                  | `f64`                                              | `16 / 9` | Stage aspect ratio, 0.1 to 10.                  |
| `labels`                 | `MediaViewportLabels`                              | English  | Toolbar labels.                                 |
| `disabled`               | `bool`                                             | `false`  | Disables zoom and pan.                          |
| `drag_extent`            | `f64`                                              | `640`    | Stage width assumed for drags on Dioxus Native. |

The focused stage pans with the arrow keys, zooms with `+`, `=`, and `-`, and fits with Home.
Dragging pans while zoomed in. Toolbar buttons disable when their action would not change the view.
`apply_media_viewport_action`, `pan_media_viewport`, and `normalize_media_viewport` expose the
same model for custom controls.

## Message

One message in a conversation.

```rust
rsx! {
    Message { from: MessageFrom::User,
        Bubble { from: MessageFrom::User, "Add lumen-dioxus to Cargo.toml." }
    }
}
```

| Prop   | Type          | Default     | Notes   |
| ------ | ------------- | ----------- | ------- |
| `from` | `MessageFrom` | `Assistant` | Author. |

Renders identically on every renderer.

## Note

**Deprecated since 7.1.** Use `Callout`, which takes the same `label`. Note works for the rest of
Lumen 7.

An editorial aside with an optional label and an accent border.

```rust
rsx! {
    Note { label: "Note", "Dioxus Native draws these components without a webview." }
}
```

| Prop              | Type                 | Default | Notes                    |
| ----------------- | -------------------- | ------- | ------------------------ |
| `label`           | `Option<String>`     | none    | Shown above the content. |
| `border_position` | `NoteBorderPosition` | `Left`  | Left, right, or none.    |

Renders identically on every renderer.

## Pill

A rounded tag or filter chip, optionally a link, with an optional count.

```rust
rsx! {
    Pill { variant: PillVariant::Brand, count: "3", "Inbox" }
}
```

| Prop      | Type             | Default   | Notes                       |
| --------- | ---------------- | --------- | --------------------------- |
| `variant` | `PillVariant`    | `Neutral` | Neutral, brand, or outline. |
| `count`   | `Option<String>` | none      | Shown after the label.      |
| `href`    | `Option<String>` | none      | Renders a link.             |

A pill is not a button; wrap it in a `button` for filter chips. Renders identically on every
renderer.

## QRCode

A QR code for a URL or text, with module shapes, colors and a logo.

```rust
rsx! {
    QRCode {
        value: "https://lumen.santi020k.com",
        label: "Open the Lumen website",
        shape: QRCodeShape::Fluid,
        color: "#4c1d95",
        gradient_color: "#be185d",
        size: 140,
    }
}
```

| Prop             | Type                    | Default          | Notes                                                     |
| ---------------- | ----------------------- | ---------------- | --------------------------------------------------------- |
| `value`          | `Option<String>`        | none             | Encoded text, also the default caption and `alt`.         |
| `src`            | `Option<String>`        | none             | A prebuilt image instead of encoding `value`.             |
| `size`           | `u32`                   | `160`            | Pixels.                                                   |
| `label`          | `Option<String>`        | none             | Accessible name. Say what the code does.                  |
| `caption`        | `Option<String>`        | none             | Replaces the value under the code.                        |
| `show_value`     | `bool`                  | `true`           | Shows the value under the code without a caption.         |
| `shape`          | `QRCodeShape`           | `Square`         | `Rounded`, `Dots`, `Fluid`, `Bars` or `Leaf`.             |
| `corners`        | `Option<QRCodeCorners>` | matches `shape`  | `Square`, `Rounded`, `Circle` or `Leaf` position markers. |
| `color`          | `Option<String>`        | `#000000`        | Hex. Falls back to black below 3:1 contrast.              |
| `corner_color`   | `Option<String>`        | module color     | Hex color of the position markers.                        |
| `background`     | `Option<String>`        | `#ffffff`        | Light hex color behind the code.                          |
| `gradient_color` | `Option<String>`        | none             | Blends the code from `color` to it.                       |
| `gradient`       | `QRCodeGradient`        | `Linear`         | Or `Radial`, from the center out.                         |
| `logo`           | `Option<String>`        | none             | Square image in the center. Raises correction to `H`.     |
| `logo_size`      | `Option<f64>`           | `0.2`            | Share of the code, from 0.1 to 0.22.                      |
| `correction`     | `QRCodeCorrection`      | `L`              | Weakest level to accept.                                  |
| `quiet_zone`     | `u32`                   | `1`              | Light margin in modules, inside the frame's padding.      |
| `error_label`    | `String`                | English sentence | Shown when the value does not fit.                        |
| `children`       | `Element`               |                  | Shown when there is no image, instead of `error_label`.   |

The code is encoded and drawn in Rust, so every renderer shows the same SVG `data:` URL as
lumen-react. `qr_code_data_url` returns the default design for other uses. Set `label` and `caption`
for Wi-Fi codes so the password stays out of the text. With a logo, keep values under about 120
characters.

## Schedule

A resource or week schedule grid, with the schedule model from `lumen-core`.

```rust
let events = vec![ScheduleEvent {
    id: "standup".into(),
    title: "Standup".into(),
    start: "2026-12-01T09:00:00Z".into(),
    end: "2026-12-01T09:15:00Z".into(),
    resource_id: None,
}];
let slots = create_schedule_slots(&["2026-12-01".to_string()], &events, &[]);

rsx! {
    Schedule { aria_label: "This week",
        div { "data-ui-schedule-grid": "",
            for slot in slots {
                div { "data-ui-schedule-slot": "",
                    for event in slot.events {
                        div { "data-ui-schedule-event": "", "{event.title}" }
                    }
                }
            }
        }
    }
}
```

| Prop       | Type      | Default | Notes                                                                    |
| ---------- | --------- | ------- | ------------------------------------------------------------------------ |
| `glass`    | `Glass`   | `Off`   | Glass intensity.                                                         |
| `children` | `Element` |         | Grid, slots, and events marked with the `data-ui-schedule-*` attributes. |

The model functions mirror `lumen-core`: `create_schedule_slots`, `move_schedule_event`,
`expand_recurring_schedule_event`, `schedule_events_overlap`, `schedule_conflicts`,
`can_place_schedule_event`, `resize_schedule_event`, and `resize_schedule_events`. They accept
`YYYY-MM-DD` and ISO date-times with `Z` or an offset, and write UTC ISO strings. A date-time
without an offset is read as UTC. Recurrence stops at `SCHEDULE_MAX_RECURRENCES` occurrences. The
JSON and `localStorage` helpers are not ported.

## SecretValue

A masked secret with Show and Hide, an optional copy action, and an optional automatic hide.

```rust
rsx! {
    SecretValue { label: "API key", value: "sk_test_example", auto_hide_after: 30_000.0 }
}
```

| Prop                  | Type                                      | Default | Notes                                                             |
| --------------------- | ----------------------------------------- | ------- | ----------------------------------------------------------------- |
| `label`               | `String`                                  |         | Names the group.                                                  |
| `value`               | `Option<String>`                          | none    | Rendered only while revealed.                                     |
| `load_value`          | `Option<Callback<(), SecretValueFuture>>` | none    | Loads the value on reveal; return `Box::pin(async move { ... })`. |
| `cache_on_hide`       | `bool`                                    | `false` | Keeps a loaded value after hiding.                                |
| `copy`                | `bool`                                    | `true`  | Copy action while revealed.                                       |
| `auto_hide_after`     | `Option<f64>`                             | none    | Milliseconds before hiding again.                                 |
| `mask`, `mask_length` | `Option<String>`, `Option<u32>`           | 8 dots  | Fixed mask that does not reveal the length.                       |
| `dots`                | `bool`                                    | `false` | Draws the mask as loose dots that clear on reveal.                |
| `labels`              | `SecretValueLabels`                       | English | Action and status text.                                           |
| `on_load_error`       | `Option<EventHandler<String>>`            | none    | Receives load errors; Lumen never logs them.                      |
| `on_state_change`     | `Option<EventHandler<SecretValueState>>`  | none    | Hidden, loading, revealed, or error.                              |
| `on_copy`             | `Option<Callback<String, bool>>`          | none    | Copies through the app, for Dioxus Native.                        |

```rust
rsx! {
    SecretValue {
        label: "Webhook secret",
        load_value: move |()| -> SecretValueFuture {
            Box::pin(async move { Ok("webhook_secret_example".to_string()) })
        },
    }
}
```

`dots` covers the mask characters, so the dots say nothing about the value or its length. They need
a browser or webview; Dioxus Native shows the characters.

While hidden, the value is not in the markup. Retry returns focus to the toggle on the web and
desktop; when an automatic hide removes the copy action, focus is not moved.

## Terminal

A terminal window with command, output, and comment lines.

```rust
rsx! {
    Terminal {
        title: "Install",
        copy: true,
        lines: vec![
            TerminalLine::command("cargo add lumen-dioxus"),
            TerminalLine::output("Adding lumen-dioxus").tone(TerminalLineTone::Success),
        ],
    }
}
```

| Prop                                        | Type                             | Default                  | Notes                                         |
| ------------------------------------------- | -------------------------------- | ------------------------ | --------------------------------------------- |
| `lines`                                     | `Vec<TerminalLine>`              | empty                    | Without lines, `children` render in the body. |
| `title`                                     | `Option<String>`                 | none                     | Window caption.                               |
| `label`                                     | `Option<String>`                 | title, then `"Terminal"` | Name of the scroll region.                    |
| `prompt`                                    | `String`                         | `"$"`                    | Decorative prompt before commands.            |
| `copy`                                      | `bool`                           | `false`                  | Copies the command lines, without prompts.    |
| `copy_value`                                | `Option<String>`                 | command lines            | Text to copy instead.                         |
| `copy_label`, `copied_label`, `error_label` | `Option<String>`                 | English                  | Copy names and feedback.                      |
| `on_copy`                                   | `Option<Callback<String, bool>>` | none                     | Copies through the app, for Dioxus Native.    |

`terminal_copy_value` returns the text the copy action writes.

## Testimonial

A customer or peer quote with its author.

```rust
rsx! {
    Testimonial {
        author: "Ada Lovelace",
        author_role: "Analyst",
        initials: "AL",
        cite: "https://example.com/notes",
        p { "The components render the same markup on every renderer." }
    }
}
```

| Prop                     | Type             | Default | Notes                                                       |
| ------------------------ | ---------------- | ------- | ----------------------------------------------------------- |
| `author`                 | `String`         |         | Always shown.                                               |
| `author_role`, `context` | `Option<String>` | none    | Title and relationship.                                     |
| `avatar_src`, `initials` | `Option<String>` | none    | Decorative avatar.                                          |
| `cite`                   | `Option<String>` | none    | `http`/`https` or root-relative; unsafe values are dropped. |
| `quote_lang`             | `Option<String>` | none    | Language of the quote.                                      |
| `featured`               | `bool`           | `false` | Larger editorial type.                                      |

lumen-react names the quote language `lang`; here it is `quote_lang`, because `lang` already sets
the language of the figure. `cite` URLs are normalized like `URL.href`; hosts that need international domain or IPv6
parsing are dropped.

## TestimonialGroup

A spotlight or grid of testimonials.

```rust
rsx! {
    TestimonialGroup {
        label: "What people say",
        items: vec![
            TestimonialGroupItem::new("Grace Hopper", "Ship it."),
            TestimonialGroupItem::new("Alan Turing", "Clear and consistent."),
        ],
    }
}
```

| Prop     | Type                                | Default     | Notes                                        |
| -------- | ----------------------------------- | ----------- | -------------------------------------------- |
| `items`  | `Option<Vec<TestimonialGroupItem>>` | none        | Data items; without them, `children` render. |
| `label`  | `Option<String>`                    | none        | Makes the group a named region.              |
| `layout` | `TestimonialGroupLayout`            | `Spotlight` | Spotlight features the first item.           |

Item quotes are plain text in a paragraph; use children for rich quotes.

## Typography

Applies Lumen's type scale to plain HTML content. Without a variant it styles article content:
headings, paragraphs, and lists. With a `variant`, it applies one type role to its text.

```rust
rsx! {
    Typography {
        h2 { "Getting started" }
        p { "Render LumenStyles once, then use the components." }
    }
    Typography { variant: TextRole::Display, h1 { "Ship calm interfaces" } }
    Typography { variant: TextRole::Lead, p { "One stylesheet, every renderer." } }
}
```

| Prop      | Type               | Default | Description                                                                                                   |
| --------- | ------------------ | ------- | ------------------------------------------------------------------------------------------------------------- |
| `variant` | `Option<TextRole>` | `None`  | `Display`, `Headline`, `Title`, `TitleSm`, `Lead`, `Body`, `BodyMd`, `BodySm`, `Label`, `Caption`, or `Micro` |

Heading roles (`Display` to `TitleSm`) use the theme's heading face, weight, and tracking. A single
heading or paragraph inside a variant takes its size and drops its margin, so pick the element for
the document outline and the variant for the look. Also takes `class`, global attributes, and
children. Renders identically on every renderer.
