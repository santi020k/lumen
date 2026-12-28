# Foundation components

Buttons, surfaces, feedback, form basics, tabs, and icons. Every example below compiles as a test
(`tests/doc_examples.rs`) and appears on the Lumen documentation site.

## Button

Runs an action. Defaults to `type="button"`, so it never submits a form by accident.

| Prop       | Type                       | Default    | Description                                                                                                                                  |
| ---------- | -------------------------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `variant`  | `ButtonVariant`            | `Default`  | `Default`, `Secondary`, `Outline`, `Ghost`, `Destructive`, `Link`, `Soft`, `Dashed`, `Raised`, `Wave`, `Iris`, `Orbit`, `Shine`, or `Launch` |
| `shape`    | `Option<ButtonShape>`      | `None`     | `Pill` for rounded ends, otherwise the theme radius                                                                                          |
| `tone`     | `Option<ButtonTone>`       | `None`     | `Danger` or `Success`, independent of the variant                                                                                            |
| `size`     | `ButtonSize`               | `Default`  | `Default`, `Sm`, `Lg`, or `Icon` (give icon buttons an `aria_label`)                                                                         |
| `disabled` | `bool`                     | `false`    | Disables the button                                                                                                                          |
| `loading`  | `bool`                     | `false`    | Spinner, `aria-busy`, `aria-disabled`; keeps focus, ignores clicks                                                                           |
| `liquid`   | `bool`                     | `false`    | Liquid press highlight; sets `data-ui-liquid="true"`                                                                                         |
| `orbit`    | `bool`                     | `false`    | Rotates a gradient around the border                                                                                                         |
| `shine`    | `bool`                     | `false`    | Sweeps a diagonal highlight across the button                                                                                                |
| `launch`   | `bool`                     | `false`    | Slides the final icon out and back in                                                                                                        |
| `r#type`   | `String`                   | `"button"` | The native button type                                                                                                                       |
| `onclick`  | `EventHandler<MouseEvent>` |            | Click handler                                                                                                                                |

```rust
let mut saved = use_signal(|| false);

rsx! {
    Button { onclick: move |_| saved.set(true), if saved() { "Saved" } else { "Save" } }
    Button { variant: ButtonVariant::Ghost, tone: ButtonTone::Danger, "Delete" }
}
```

With `liquid`, a primary pointer press starts the highlight where it lands, and Enter or Space
start it in the center. Key repeats don't restart it. Clicks, focus and the button's role stay the
same.

Browsers and webviews animate the press. Dioxus Native keeps the regular button.

`orbit`, `shine` and `launch` mix the matching variant effects into any variant. Each is off by
default and adds only its class, so they combine with each other, `tone`, `shape` and `liquid`.
For a rolling label, put a `TextRoll` inside the button, and place a `launch` icon after the label.

```rust
rsx! {
    Button { variant: ButtonVariant::Outline, orbit: true, shine: true, launch: true,
        TextRoll { text: "Get started" }
        Icon { icon: &icons::lucide::ARROW_RIGHT }
    }
}
```

## Card

Groups related content on a surface. Compose it with `CardHeader`, `CardTitle`, `CardDescription`,
`CardContent`, and `CardFooter`.

For a browser view transition, give the card or one of its parts a `transition_name` and use
the same name in the destination view. Each name must be unique on a page. The prop sets
`view-transition-name` and `view-transition-class: ui-shared`. An explicit inline style wins.
Blank names, reserved CSS keywords and names over 128 UTF-16 code units are ignored.

| Prop      | Type          | Default       | Description                                      |
| --------- | ------------- | ------------- | ------------------------------------------------ |
| `variant` | `CardVariant` | `Default`     | `Default`, `Interactive`, `Muted`, or `Unstyled` |
| `density` | `CardDensity` | `Comfortable` | `Comfortable`, `Compact`, or `Spacious`          |
| `glass`   | `Glass`       | `Off`         | `On`, `Subtle`, or `Strong`; also accepts `true` |

```rust
rsx! {
    Card {
        CardHeader {
            CardTitle { "Workspace plan" }
            CardDescription { "Shared libraries and audit logs." }
        }
        CardContent { "Billed yearly. Cancel anytime." }
        CardFooter {
            Button { variant: ButtonVariant::Secondary, "Compare plans" }
            Button { "Upgrade" }
        }
    }
}
```

Renderer notes: glass needs `backdrop-filter`, which Dioxus Native draws only with its Skia
renderer.

## CardHeader

The title area of a `Card`. See also the `Card` example.

```rust
rsx! {
    Card {
        CardHeader {
            CardTitle { "Usage" }
            CardDescription { "Resets on the first of each month." }
        }
    }
}
```

## CardTitle

The heading of a `Card`. Use `transition_name` here to share just the title between views.

```rust
rsx! {
    Card {
        CardHeader { CardTitle { transition_name: "billing-title", "Billing" } }
    }
}
```

## CardDescription

Supporting text under a `CardTitle`. See also the `Card` example.

```rust
rsx! {
    Card {
        CardHeader {
            CardTitle { "Team members" }
            CardDescription { "Invite people to collaborate on this workspace." }
        }
    }
}
```

## CardContent

The body of a `Card`. See also the `Card` example.

```rust
rsx! {
    Card {
        CardContent { "Billed yearly. Cancel anytime." }
    }
}
```

## CardFooter

The action row of a `Card`. See also the `Card` example.

```rust
rsx! {
    Card {
        CardContent { "Your trial ends in 3 days." }
        CardFooter {
            Button { variant: ButtonVariant::Secondary, "Later" }
            Button { "Upgrade" }
        }
    }
}
```

## Badge

Labels a status or category.

| Prop      | Type           | Default   | Description                                                                                         |
| --------- | -------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `variant` | `BadgeVariant` | `Default` | `Default`, `Secondary`, `Outline`, `Success`, `Warning`, `Destructive`, or `Info` (soft brand tone) |
| `dot`     | `bool`         | `false`   | Leads the label with a decorative status dot in the badge's tone                                    |

```rust
rsx! {
    Badge { dot: true, variant: BadgeVariant::Success, "Paid" }
}
```

## Alert

Shows a prominent message.

| Prop      | Type           | Default   | Description                                       |
| --------- | -------------- | --------- | ------------------------------------------------- |
| `variant` | `AlertVariant` | `Default` | `Default`, `Success`, `Warning`, or `Destructive` |
| `glass`   | `Glass`        | `Off`     | Glass intensity                                   |

```rust
rsx! {
    Alert { variant: AlertVariant::Destructive,
        strong { "Build failed. " }
        "Check the logs."
    }
}
```

## Progress

A determinate progress bar. Values are clamped like every Lumen adapter (`normalize_progress`).

| Prop          | Type             | Default | Description                                                                                   |
| ------------- | ---------------- | ------- | --------------------------------------------------------------------------------------------- |
| `value`       | `f64`            | `0.0`   | Current value                                                                                 |
| `max`         | `f64`            | `100.0` | Maximum; invalid values fall back to 100                                                      |
| `show_value`  | `bool`           | `false` | Shows the value beside the bar; the root keeps its `progressbar` values                       |
| `value_label` | `Option<String>` | `None`  | With `show_value`, the visible value and `aria-valuetext`; defaults to the rounded percentage |
| `liquid`      | `bool`           | `false` | Fills a circle from the bottom up, following the measured value                               |

```rust
rsx! {
    Progress { value: 62.0, show_value: true, aria_label: "Upload progress" }
}
```

## Spinner

An indeterminate loading indicator. A named spinner announces as `status`; an unnamed one is
hidden from assistive technology.

```rust
rsx! {
    Spinner { aria_label: "Loading projects" }
}
```

## Avatar

A person or entity image with a text fallback. Set `transition_name` to share the avatar
between browser views. The name stays on the outer element when its image changes.

| Prop       | Type             | Default | Description                                                                        |
| ---------- | ---------------- | ------- | ---------------------------------------------------------------------------------- |
| `src`      | `Option<String>` | `None`  | Image URL; without it the fallback renders                                         |
| `alt`      | `String`         | `""`    | Image description                                                                  |
| `fallback` | `String`         | `""`    | Text shown without an image, usually initials                                      |
| `size`     | `AvatarSize`     | `Md`    | `Sm`, `Md`, or `Lg`; inside a table, an avatar left at `Md` shrinks to fit the row |

```rust
rsx! {
    Avatar { fallback: "SM", alt: "Santiago Molina" }
}
```

## Separator

A thematic break between groups of content.

| Prop          | Type          | Default      | Description                |
| ------------- | ------------- | ------------ | -------------------------- |
| `orientation` | `Orientation` | `Horizontal` | `Horizontal` or `Vertical` |

```rust
rsx! {
    Separator {}
}
```

## Label

A form label. Point it at a control with `r#for`.

```rust
rsx! {
    Label { r#for: "email", "Email" }
    Input { id: "email", r#type: "email" }
}
```

## Input

A single-line text input. Accepts every `<input>` attribute.

| Prop                   | Type                      | Default   | Description              |
| ---------------------- | ------------------------- | --------- | ------------------------ |
| `r#type`               | `String`                  | `"text"`  | Native input type        |
| `visual_size`          | `ControlSize`             | `Default` | `Default`, `Sm`, or `Lg` |
| `oninput` / `onchange` | `EventHandler<FormEvent>` |           | Edit and commit handlers |

```rust
let mut email = use_signal(String::new);

rsx! {
    Input {
        r#type: "email",
        placeholder: "you@example.com",
        value: email(),
        oninput: move |event: FormEvent| email.set(event.value()),
    }
}
```

Renderer notes: placeholders do not show on Dioxus Native yet.

## Textarea

A multi-line text input.

| Prop   | Type  | Default | Description  |
| ------ | ----- | ------- | ------------ |
| `rows` | `u32` | `4`     | Visible rows |

```rust
rsx! {
    Textarea { rows: 3, value: "Designer and maintainer." }
}
```

## Field

Groups a label, a control, and its validation message. An invalid field sets `aria-invalid` on its
control and links the `FieldError` with `aria-describedby`.

| Prop           | Type                                       | Default | Description                                                     |
| -------------- | ------------------------------------------ | ------- | --------------------------------------------------------------- |
| `control_id`   | `Option<String>`                           | `None`  | Id of the control; a labelled field generates one               |
| `invalid`      | `bool`                                     | `false` | Marks the field and its control as invalid                      |
| `described_by` | `Option<String>`                           | `None`  | Extra description ids                                           |
| `label`        | `Option<String>`                           | `None`  | Renders the label, required mark, hint and error                |
| `hint`         | `Option<String>`                           | `None`  | Help text of a labelled field, linked with `aria-describedby`   |
| `error`        | `Option<String>`                           | `None`  | Explicit message; wins over the form's error for `name`         |
| `name`         | `Option<String>`                           | `None`  | Field name in a `Form`; a labelled field also names its control |
| `required`     | `bool`                                     | `false` | Required mark and flag; checked by a managed `Form`             |
| `validate`     | `Option<Callback<String, Option<String>>>` | `None`  | The field's own rule in a managed `Form`                        |
| `value`        | `Option<String>`                           | `None`  | Controlled value of a control that doesn't report to the form   |
| `glass`        | `Glass`                                    | `Off`   | Glass intensity                                                 |
| `span`         | `FieldSpan`                                | `Full`  | Share of a `FieldGroup` row: `Full`, `Half`, or `Third`         |

With a `label`, the field renders its own `Label`, a required mark, the `hint` and a `FieldError`,
and gives its control the `id`, `name`, `required` and `aria-describedby` it needs, like
lumen-react's labelled `Field`. The control's own props win. Inside a `Form`, the field shows the
form's error for its `name`; see [Form](inputs.md#run-the-whole-form) for the whole workflow.

```rust
rsx! {
    Field { error: "Use at least 3 characters.", hint: "People see this on your profile.",
        label: "Username", name: "username", required: true,
        Input { value: "a" }
    }
}
```

Without a `label`, the field renders only its children:

```rust
let mut name = use_signal(String::new);
let invalid = name().trim().is_empty();

rsx! {
    Field { control_id: "name", invalid,
        Label { r#for: "name", "Name" }
        Input { id: "name", value: name(), oninput: move |event: FormEvent| name.set(event.value()) }
        FieldError { message: invalid.then(|| "Enter your name.".to_string()) }
    }
}
```

## FieldError

The validation message of a `Field`; hidden while there is no message. See also the `Field` example.

```rust
rsx! {
    Field { control_id: "username", invalid: true,
        Label { r#for: "username", "Username" }
        Input { id: "username", value: "a" }
        FieldError { message: "Use at least 3 characters." }
    }
}
```

## Checkbox

A checkbox, controlled (`checked`) or uncontrolled (`default_checked`), with an `indeterminate`
mixed state. `onchange` receives the new state.

| Prop              | Type                        | Default         | Description                          |
| ----------------- | --------------------------- | --------------- | ------------------------------------ |
| `checked`         | `Option<bool>`              | `None`          | Controlled state                     |
| `default_checked` | `bool`                      | `false`         | Initial uncontrolled state           |
| `indeterminate`   | `bool`                      | `false`         | Shows the mixed state                |
| `name` / `value`  | `Option<String>` / `String` | `None` / `"on"` | Submits a hidden input while checked |
| `onchange`        | `EventHandler<bool>`        |                 | Receives the new state               |

```rust
let mut remember = use_signal(|| true);

rsx! {
    label {
        Checkbox { checked: remember(), onchange: move |next| remember.set(next) }
        "Remember me"
    }
}
```

Renderer notes: renders `<button role="checkbox">` with `aria-checked` on every renderer, because
Dioxus Native ignores `appearance: none` on native inputs. lumen-react renders a native checkbox.
On Native a decorative span draws the check or mixed mark. Space and Enter toggle the control.

## Switch

An on/off switch with the same props as `Checkbox`.

```rust
let mut notifications = use_signal(|| true);

rsx! {
    Switch {
        checked: notifications(),
        onchange: move |next| notifications.set(next),
        aria_label: "Notifications",
    }
}
```

Renderer notes: renders `<button role="switch">`, for the same reason as `Checkbox`.
On Native a decorative span draws the thumb.

## Tabs

Tabs with roving focus. Arrow keys, Home, and End move the selection; disabled tabs are skipped.
Compose it with `TabsList`, `TabsTrigger`, and `TabsPanel`.
On Dioxus Native, arrow keys continue from the selected tab while keyboard focus stays on the
original trigger.

| Prop              | Type                   | Default      | Description                       |
| ----------------- | ---------------------- | ------------ | --------------------------------- |
| `default_value`   | `String`               | `""`         | Initially selected tab            |
| `on_value_change` | `EventHandler<String>` |              | Called with the new value         |
| `orientation`     | `Orientation`          | `Horizontal` | Arrow-key direction               |
| `glass`           | `Glass`                | `Off`        | Glass intensity                   |
| `indicator`       | `bool`                 | `false`      | Moving selection underline        |
| `liquid`          | `bool`                 | `false`      | Liquid style; implies `indicator` |

The `indicator` underline follows the selected tab. With `liquid`, it stretches across both tabs
on the way. Reduced motion, from `data-ui-motion="reduce"` or the system setting, moves it at once.
It is decorative: selection, focus and keyboard behavior are unchanged.

```rust
rsx! {
    Tabs { default_value: "overview",
        TabsList { aria_label: "Project sections",
            TabsTrigger { value: "overview", "Overview" }
            TabsTrigger { value: "activity", "Activity" }
        }
        TabsPanel { value: "overview", "12 open issues." }
        TabsPanel { value: "activity", "Three pull requests merged today." }
    }
}
```

## Icon

An inline icon that follows the text color. Disable `icon-names` and pass constants from
`icons::lucide` to link just the icons you use. Runtime names need `icon-names` and brand
names such as `brand:github` also need `brand-icons`. On Native, wrap the app in `LumenTheme`
so icons can use the theme ink and the foreground of a surrounding `Button` or `ButtonLink`.

| Prop    | Type                        | Default   | Description                                   |
| ------- | --------------------------- | --------- | --------------------------------------------- |
| `icon`  | `Option<&'static IconData>` | `None`    | Artwork, such as `&icons::lucide::TRASH`      |
| `name`  | `Option<String>`            | `None`    | Runtime name, such as `"trash"`               |
| `label` | `Option<String>`            | `None`    | Accessible name; unnamed icons are decorative |
| `size`  | `IconSize`                  | `Default` | `Default`, `Sm`, `Lg`, or `Xl`                |

Living icons swap between layered states. Pass a `LivingIconPreset` (`Copy`, `Download`, `Play`,
`Bookmark`, `Microphone`) or `LivingIcon::icons([...])` with two to four icons, then set `state`.
An unknown state shows the first one. Without `living`, `Icon` renders as before. On Native,
the icon paints only the current state, without motion.

| Prop                | Type                           | Default | Description                                        |
| ------------------- | ------------------------------ | ------- | -------------------------------------------------- |
| `living`            | `Option<LivingIcon>`           | `None`  | A preset or an icon list; takes precedence         |
| `state`             | `Option<String>`               | `None`  | Preset state, or the icon index or name for a list |
| `progress`          | `Option<f64>`                  | `None`  | `0` to `100` for the `Download` ring               |
| `paused`            | `bool`                         | `false` | Stops loops while state changes stay visible       |
| `living_transition` | `Option<LivingIconTransition>` | `Scale` | How an icon list swaps; presets keep their own     |

```rust
rsx! {
    Icon { icon: &icons::lucide::SEARCH, label: "Search" }
    Icon { name: "trash", size: IconSize::Lg }
    Icon { living: LivingIconPreset::Copy, state: "copied", label: "Copied" }
    Icon { living: LivingIconPreset::Download, state: "progress", progress: 40.0 }
    Icon {
        living: LivingIcon::icons([&icons::lucide::SUN, &icons::lucide::MOON]),
        state: "moon",
        living_transition: LivingIconTransition::Rotate,
    }
}
```

## LumenTheme

Applies a color scheme and appearance preset to its children and paints the canvas, text color,
and font. Lumen's stylesheet reads the same `data-theme`, `data-lumen-scheme`, and
`data-lumen-preset` attributes on any ancestor, so it works on every renderer. Wrap the whole app,
or nest it to theme one section. This component is specific to lumen-dioxus; on the web, other
adapters set the same attributes on `<html>`.

| Prop                 | Type                         | Default   | Description                                                                                         |
| -------------------- | ---------------------------- | --------- | --------------------------------------------------------------------------------------------------- |
| `scheme`             | `LumenScheme`                | `Light`   | `Light` or `Dark`                                                                                   |
| `preset`             | `LumenPreset`                | `Default` | `Default`, `Classic`, `Paper`, `Luminous`, `Voltage`, `Signal`, `Studio`, `Mono`, `Aura`, or `Dots` |
| `native_svg_palette` | `Option<ThemeBuilderTokens>` | `None`    | Literal HSL token overrides for Native icons and charts.                                            |

```rust
let mut scheme = use_signal(|| LumenScheme::Light);

rsx! {
    LumenStyles {}
    LumenTheme { scheme: scheme(), preset: LumenPreset::Paper,
        Button { onclick: move |_| scheme.set(scheme().toggled()), "Toggle dark mode" }
    }
}
```

`Aura` paints primary buttons, checked switches, progress bars, and other large brand fills with a
violet-to-blue gradient, layered over the solid brand color.

For a custom palette, provide both CSS for the page and matching colors for the isolated SVGs.
Nested themes start with their own preset. Unsupported values fall back to the preset.

```rust
let mut tokens = ThemeBuilderTokens::new();
tokens.set("chart-series-1", "215 82% 45%");
tokens.set("brand-solid", "215 82% 35%");
tokens.set("on-brand", "0 0% 100%");
let style = theme_builder_style(&tokens, ThemeBuilderScheme::Light);
rsx! {
    LumenTheme { style, native_svg_palette: tokens,
        Button { Icon { icon: &icons::lucide::SEARCH } "Search" }
        Sparkline { label: "Orders", values: vec![1.0, 3.0, 2.0] }
    }
}
```

Renderer notes: the Aura gradient is a plain three-stop `linear-gradient` layered over the solid
brand color. Dioxus Native and webviews draw it; a renderer that can't shows the solid brand color.
