<h1 align="center">Lumen UI · Dioxus</h1>

<p align="center">Rust components · Web, desktop, mobile, and Dioxus Native · Shared Lumen CSS</p>

<p align="center">
  <a href="https://crates.io/crates/lumen-dioxus"><img src="https://img.shields.io/crates/v/lumen-dioxus?style=flat-square" alt="crates.io version"></a>
  <a href="https://docs.rs/lumen-dioxus"><img src="https://img.shields.io/docsrs/lumen-dioxus?style=flat-square" alt="docs.rs"></a>
  <a href="https://github.com/santi020k/lumen/blob/main/LICENSE"><img src="https://img.shields.io/badge/license-MIT-13967e?style=flat-square" alt="MIT license"></a>
</p>

[Lumen Dioxus setup guide](https://lumen.santi020k.com/docs/frameworks/dioxus)

**Crate:** `lumen-dioxus` · **Dioxus:** 0.7 · **Rust:** 1.88 or later

`lumen-dioxus` brings every [Lumen](https://lumen.santi020k.com) component to
[Dioxus](https://dioxuslabs.com). The components render the same classes, attributes, and ARIA as
`@santi020k/lumen-react` and share Lumen's stylesheet, so an app looks the same in a browser, in a
desktop or mobile webview, and in **Dioxus Native**, which draws HTML and CSS with the
[Blitz](https://github.com/DioxusLabs/blitz) engine instead of a webview. Interactions run in Rust,
so they also work where there is no JavaScript.

**On this page:** [Install](#install) · [Quick start](#quick-start) · [Renderers](#renderers) ·
[Theming](#theming) · [Forms](#forms) · [Icons](#icons) · [Components](#components) ·
[Behavior and accessibility](#behavior-and-accessibility) ·
[Dioxus Native support](#dioxus-native-support) · [Versioning](#versioning) ·
[Development](#development)

## Install

On Linux and FreeBSD, check your application's desktop backend for
[RUSTSEC-2026-0724](https://rustsec.org/advisories/RUSTSEC-2026-0724.html) and
[GHSA-v9rf-3vmw-55xv](https://github.com/advisories/GHSA-v9rf-3vmw-55xv). Use zbus 5.19.3 or
later in the 5.x series, or 6.12.0 or later, and zvariant 5.15.2 or later.
If present, update zgvariant to 2.1.0 or later. If AccessKit still pulls in zbus 4, apply the
[AccessKit patch](https://github.com/santi020k/lumen/tree/main/vendor/zbus) in your workspace
root. Cargo does not inherit patches from libraries, so the gallery's patch does not reach your
app.

In a Dioxus 0.7 project, install the published crate from crates.io.

```sh
cargo add lumen-dioxus
```

The `Cargo.toml` example below uses Lumen 7. For an app that stays on v6, use the
[v6 examples](https://github.com/santi020k/lumen/tree/v6.1.0/packages/dioxus#install).

```toml
[dependencies]
dioxus = { version = "0.7", features = ["web"] }
lumen-dioxus = "7.2"
```

Pick the renderer in your app's own `dioxus` dependency: `web`, `desktop`, `mobile`, or `native`.
`lumen-dioxus` only depends on Dioxus's component, HTML, signal, hook, and document APIs, so it
works with any of them. Optional features:

| Feature       | Default | What it adds                                                                        |
| ------------- | ------- | ----------------------------------------------------------------------------------- |
| `icon-names`  | Yes     | Runtime icon names (`Icon { name: "trash" }`); links the full Lucide catalog        |
| `locale-data` | Yes     | ICU4X and CLDR for locale-aware numbers, slider readings and zoom percentages       |
| `brand-icons` | No      | Font Awesome Free brand icons, as `icons::brand` constants and `brand:<name>` names |
| `fonts`       | No      | The theme fonts, about 754 KB; see [Fonts](#fonts)                                  |

## Quick start

For translated pages, build locales with `LanguageToggleLocale::new("Español", "es").href("/es")`.
See the [navigation guide](docs/components/navigation.md#languagetoggle) for route links and
header submenus and the [content guide](docs/components/content.md#installcommand) for install commands.

Render `LumenStyles` once near the root, wrap the app in `LumenTheme`, and use the components from
the prelude:

```rust
use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

fn main() {
    dioxus::launch(App);
}

#[component]
fn App() -> Element {
    let mut notifications = use_signal(|| true);

    rsx! {
        LumenStyles {}
        LumenTheme {
            Card {
                CardHeader {
                    CardTitle { "Workspace plan" }
                    CardDescription { "Shared libraries and audit logs." }
                }
                CardContent {
                    label {
                        Switch {
                            checked: notifications(),
                            onchange: move |next| notifications.set(next),
                        }
                        "Notifications"
                    }
                }
                CardFooter {
                    Button { variant: ButtonVariant::Secondary, "Compare plans" }
                    Button { onclick: move |_| {}, "Upgrade" }
                }
            }
        }
    }
}
```

`LumenStyles` embeds the stylesheet in a `<style>` element. If you load styles another way,
`lumen_dioxus::LUMEN_CSS` holds the same CSS as a string.

Every component also accepts `class` (appended after the Lumen classes) and any attribute its root
HTML element accepts, such as `id`, `aria_label`, or `r#for`. Props follow the React adapter in
snake case: `default_value`, `on_value_change`, and so on.

### Fonts

Text uses the system font by default. Every theme font stack ends in a system family, so an app
draws text without embedding any font bytes.

To draw the theme fonts (Inter, Manrope, Bricolage Grotesque, Montserrat, Geist, and JetBrains Mono), enable the
`fonts` feature:

```toml
lumen-dioxus = { version = "7.2", features = ["fonts"] }
```

`LumenStyles` then adds a second `<style>` element with the faces as WOFF2 data URLs, about 754 KB.
`lumen_dioxus::LUMEN_FONTS_CSS` holds the same CSS if you load styles yourself. Dioxus Native has
no font loader, so it needs `fonts` to draw the theme faces. Web, desktop and mobile apps can load
the fonts another way instead.

## Renderers

| Renderer         | Your `dioxus` features | Run                                         | Notes                                                             |
| ---------------- | ---------------------- | ------------------------------------------- | ----------------------------------------------------------------- |
| Web              | `["web"]`              | `dx serve --platform web`                   | Full support                                                      |
| Desktop          | `["desktop"]`          | `dx serve --platform desktop`               | System webview; full support                                      |
| Mobile           | `["mobile"]`           | `dx serve --platform ios` or `android`      | System webview; full support                                      |
| Dioxus Native    | `["native"]`           | `dx serve --platform native` or `cargo run` | Blitz engine; see [Dioxus Native support](#dioxus-native-support) |
| Server rendering | `dioxus-ssr`           | `dioxus_ssr::render_element(...)`           | Static HTML, for sites and emails                                 |

The repository's `packages/dioxus` folder holds runnable examples that share one gallery page with
every component. Run them from a checkout; the published crate leaves out the examples and tests:

```sh
cargo run --example gallery --features native-example   # Dioxus Native
cargo run --example desktop --features desktop-example  # desktop webview
dx serve --example web --features web-example --platform web
cargo run --example ssr > lumen.html                    # server rendering
```

For a smaller Native preview of localized numbers and nested chart themes, run from
`packages/dioxus` with build output outside the checkout:

```sh
CARGO_TARGET_DIR=/tmp/lumen-dioxus-target cargo run --example platform_gaps --features native-example
```

## Theming

`LumenTheme` sets the color scheme and appearance preset for its children, using the same
`data-theme`, `data-lumen-scheme`, and `data-lumen-preset` attributes as every Lumen adapter, and
paints the canvas background, text color, and font. Nest it to theme one section differently.

```rust
let mut scheme = use_signal(|| LumenScheme::Light);

rsx! {
    LumenStyles {}
    LumenTheme { scheme: scheme(), preset: LumenPreset::Paper,
        Button { onclick: move |_| scheme.set(scheme().toggled()), "Toggle dark mode" }
    }
}
```

Presets: `Default`, `Classic` (the Lumen 5 look), `Paper`, `Luminous`, `Voltage`, `Signal`,
`Studio` (dense and quiet, for pro tools), `Mono` (JetBrains Mono and square corners),
`Dots` (Geist, orange actions and pill controls), and
`Aura` (a violet-to-blue gradient on filled brand
surfaces, brand-tinted glow elevation, and Geist type, for AI products and developer tools). Glass
surfaces are opt-in per component with `glass`.

Aura's gradient is a plain `linear-gradient` layered over the solid brand color, so Dioxus Native
draws it too. A renderer that can't draw the gradient shows that solid color instead.

Lumen 6 retires the `Field`, `Clay`, and `KinJar` presets, and `LumenPreset::Studio` replaces the
color-only Lumen 5 `Studio` preset. To recreate a retired preset, generate CSS with
`@santi020k/lumen-core` in a build step:
`exportLumenPaletteCss('clay', createLumenPalette(lumenPaletteStarters.clay.seeds))`. The starters
are starting points based on the retired themes. Load the CSS after `LumenStyles` and set
`"data-lumen-palette": "clay"` on `LumenTheme`. For KinJar, pair the `kinjar` palette with
`LumenPreset::Luminous`. For a look closer to the Lumen 5 Studio preset, pair the `studio` palette
with `LumenPreset::Default`.
On Dioxus Native or another CSS engine without `@scope`, repeat `data-lumen-palette` on each nested
scheme or preset boundary; the direct palette rule works without scoped CSS support.

## Forms

Set `field_variant` and `label_placement` on `Form` to give every field one look. `FormSection`
titles a part of the form, `FieldGroup` joins related fields in one frame, `ChoiceList` shows cards
as rows, and `FormActions` holds the status and the buttons.

```rust
rsx! {
    Form { field_variant: FieldVariant::Filled, label_placement: LabelPlacement::Inside,
        FormSection { title: "Payment",
            FieldGroup { legend: "Card details",
                Field { control_id: "number",
                    Label { r#for: "number", "Card number" }
                    Input { id: "number", name: "number" }
                }
                Field { control_id: "expiry", span: FieldSpan::Half,
                    Label { r#for: "expiry", "Expiry" }
                    Input { id: "expiry", name: "expiry" }
                }
                Field { control_id: "code", span: FieldSpan::Half,
                    Label { r#for: "code", "Security code" }
                    Input { id: "code", name: "code" }
                }
            }
        }
        FormActions {
            Button { r#type: "submit", "Pay" }
        }
    }
}
```

## Motion

Every dot component except `DotStatus`, a `SecretValue` with `dots`, and a `WorldMap` with
`WorldMapEntrance::Assemble` draw their dots on a canvas on the web and in desktop and mobile
webviews. The crate embeds that code and loads it once per page with the first
component that needs it. Elsewhere they show their CSS, text, picture, or finished content. The same
code draws the SVG line of a `Thread`, which Dioxus Native leaves out. Where dots
carry a state, loose ones are pending or covered and settled ones are done. Add a `MotionToggle` so
people can pause every Lumen animation; it remembers the choice.

On the web and in desktop and mobile webviews, `MotionGroup` animates changes to direct children
with stable `key` and `"data-ui-motion-key"` values. Toast stacks, tag removals and client sorts
of up to 100 table records use the same behavior automatically. With reduced motion, on Dioxus
Native or without Web Animations, the list updates immediately.

For browser view transitions, give `Card`, `CardTitle`, `Image`, `MediaThumbnail` or `Avatar` a
`transition_name` and reuse it in the next view. Keep each name unique within a page. The prop
emits the CSS name and the `ui-shared` class, including in server-rendered HTML. To opt into
same-origin page transitions, serve Lumen's
[page transition stylesheet](https://github.com/santi020k/lumen/blob/main/packages/lumen/styles/page-transitions.css)
after `LumenStyles`. Dioxus Native ignores these browser declarations.

## Icons

The complete [Lucide](https://lucide.dev) catalog is available as constants in
`lumen_dioxus::icons::lucide`. Use constants with `icon-names` off to link just the icons you use.
The default configuration also resolves names at runtime.

```rust
rsx! {
    Icon { icon: &icons::lucide::SEARCH, label: "Search" }
    Icon { name: "trash" }
}
```

Unnamed icons are decorative and hidden from assistive technology. With the `brand-icons` feature,
`Icon { name: "brand:github" }` resolves Font Awesome Free brand icons.

Runtime names stay enabled by default so an upgrade keeps existing `Icon { name: ... }` calls
working. To drop the lookup table and keep localized display numbers, use this dependency.

```toml
lumen-dioxus = { version = "7.2", default-features = false, features = ["locale-data"] }
```

### Living icons

Give `Icon` a `living` preset (`Copy`, `Download`, `Play`, `Bookmark` or `Microphone`) or a list
of two to four icons, then change `state`. The markup matches the other Lumen adapters, and the
stylesheet animates between states. Without `living`, `Icon` renders exactly as before. Presets
and `LivingIcon::icons` use constants, so they work with `icon-names` off.

```rust
rsx! {
    Icon { living: LivingIconPreset::Copy, state: if copied() { "copied" } else { "idle" }, label: "Copy" }
    Icon { living: LivingIconPreset::Download, state: "progress", progress: 40.0 }
    Icon {
        living: LivingIcon::icons([&icons::lucide::SUN, &icons::lucide::MOON]),
        state: if dark() { "moon" } else { "sun" },
        living_transition: LivingIconTransition::Rotate,
    }
}
```

`paused: true` stops loops such as the microphone spinner. Layers are decorative, so label the
icon or its button with the current action. Dioxus Native draws no CSS transitions on SVG, so
there the icon paints only the current state as one static SVG: the download ring shows its
progress (a quarter ring when indeterminate) and loops stay still.

## Number localization

Version 7 groups the ICU4X formatter and generated unit tables under the default `locale-data`
feature. **If you already use `default-features = false`, enable `locale-data` to retain
localized display numbers.** Without it, `FormattedNumber`, `ImageComparison` and `MediaViewport`
use English for all locales, including their accessible readings. Numeric input editing uses
separate tables. Set `features = ["icon-names"]` with defaults off to retain just runtime icon lookup.

The Dioxus workflow reports stripped Linux binary sizes for the same `feature_size` SSR example
with neither, either and both default features. Compare them for the relative cost of each
feature. A deployed app's size also depends on its renderer, target and other dependencies.

With `locale-data`, `FormattedNumber`, `ImageComparison` value text, and `MediaViewport` zoom text honor BCP 47
`locale` values on every renderer, including Native. Examples include `es-CO` for Colombian
currency and `ar-EG-u-nu-latn` for an Arabic locale with Latin digits. Numbers retain their
machine-readable value while grouping, digits, currency placement, units, compact text, and
screen-reader long readings use the requested locale.

Omitted, malformed, oversized, and unsupported language tags fall back to `en`; supported
regional tags use ICU's locale fallback. Invalid numeric input or unavailable formatting data
uses the component's `fallback` instead of mislabeling English text as localized output.
`currency_name: Never` retains the visible reading, `Always` names the currency, and `Auto`
checks the symbol actually shown in that locale. `FormattedDate`'s optional built-in date/time
formatting remains English/UTC; applications can supply localized date text as children.

The implementation uses pure-Rust [ICU4X 2.4](https://icu4x.unicode.org/) with Rust 1.88 unchanged.
Currency and compact APIs are experimental and pinned exactly (`icu_experimental = 0.7.0`);
their types are private to Lumen. Upgrade those packages together and review the independent
Intl reference fixtures before release. ICU supplies compiled locale data; generated Unicode
CLDR unit patterns supplement unit categories not covered by ICU4X's formatter yet. Those
patterns cover 657 locale records, deduplicated to 187 tables (about 1.8 MB of Rust source).
This source size is not a measured binary or application bundle increase.

Regenerate with `node scripts/generate-dioxus-unit-locales.mjs` and
`node scripts/generate-dioxus-number-locales-fixtures.mjs` from the repository root. Both accept
`--check` to compare without writing. The unit generator downloads the SHA-512-pinned CLDR 49
archive and therefore needs network access even with `--check`. Both generators require
exactly Node 24.21.0 with ICU 78.3 and reject other generator runtimes before reading,
fetching, or writing data, including in `--check` mode; the application's supported runtimes are
unchanged. Neither requires installing a JavaScript package.
Redistributed locale data is covered by [LOCALE_NOTICES.md](LOCALE_NOTICES.md).

## Components

`lumen-dioxus` covers every component in the Lumen catalog. Each group links to its reference, with
props, a compiled example, and renderer notes. The same examples appear as the **Dioxus** tab on
every [component page](https://lumen.santi020k.com/docs/components) of the documentation site.

BarChart and LineChart default to matching 640 × 240 plots. Both accept `width` and `height`;
RangeChart and ComboChart accept the same dimensions with 640 × 320 defaults. These coordinate
frames scale responsively; pass `width: 480.0` to retain the earlier bar-chart proportions.
Value gutters account for compact 22px labels and custom formatter callbacks. Line and combo
series support `.with_dash(ChartSeriesDash::Dashed)` (`Solid` and `Dotted` are also available);
leave `dash` unset to retain automatic series patterns. Direct `ChartSeries` literals need the
new `dash: None` field. Dioxus Native embeds both automatic and explicit patterns in the SVG.

<!-- BEGIN:generated-components -->

**[Charts](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md)** (18): [`Chart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#chart), [`Sparkline`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#sparkline), [`BarChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#barchart), [`LineChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#linechart), [`PieChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#piechart), [`ScatterChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#scatterchart), [`Heatmap`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#heatmap), [`RangeChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#rangechart), [`ComboChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#combochart), [`CalendarHeatmap`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#calendarheatmap), [`FunnelChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#funnelchart), [`BoxPlot`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#boxplot), [`BulletChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#bulletchart), [`LollipopChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#lollipopchart), [`DumbbellChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#dumbbellchart), [`Histogram`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#histogram), [`WaterfallChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#waterfallchart), [`ChartMotion`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/charts.md#chartmotion)

**[Content](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md)** (32): [`Agenda`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#agenda), [`Attachment`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#attachment), [`AttachmentList`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#attachmentlist), [`AttachmentPreview`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#attachmentpreview), [`Bubble`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#bubble), [`Code`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#code), [`CodeTabs`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#codetabs), [`CoverImage`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#coverimage), [`DeviceFrame`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#deviceframe), [`Eyebrow`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#eyebrow), [`FloatingBadge`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#floatingbadge), [`FormattedDate`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#formatteddate), [`FormattedNumber`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#formattednumber), [`Image`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#image), [`ImageComparison`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#imagecomparison), [`InstallCommand`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#installcommand), [`Item`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#item), [`Kbd`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#kbd), [`Marker`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#marker), [`MediaFilmstrip`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#mediafilmstrip), [`MediaThumbnail`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#mediathumbnail), [`MediaViewport`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#mediaviewport), [`Message`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#message), [`Note`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#note), [`Pill`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#pill), [`QRCode`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#qrcode), [`Schedule`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#schedule), [`SecretValue`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#secretvalue), [`Terminal`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#terminal), [`Testimonial`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#testimonial), [`TestimonialGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#testimonialgroup), [`Typography`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/content.md#typography)

**[Data components](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md)** (33): [`Stat`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#stat), [`StatLabel`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#statlabel), [`StatValue`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#statvalue), [`StatDescription`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#statdescription), [`StatIcon`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#staticon), [`StatTrend`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#stattrend), [`StatGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#statgroup), [`Meter`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#meter), [`Rating`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#rating), [`Timeline`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#timeline), [`Timer`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#timer), [`Descriptions`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#descriptions), [`DescriptionItem`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#descriptionitem), [`DescriptionTerm`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#descriptionterm), [`DescriptionDetail`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#descriptiondetail), [`Table`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#table), [`DataTable`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#datatable), [`Tree`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#tree), [`TreeGrid`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#treegrid), [`VirtualList`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#virtuallist), [`ReorderableList`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#reorderablelist), [`ChangeSummary`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#changesummary), [`FilterBar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#filterbar), [`ThemeBuilder`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#themebuilder), [`WorldMap`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#worldmap), [`ApprovalCard`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#approvalcard), [`PromptComposer`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#promptcomposer), [`SourceCitation`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#sourcecitation), [`StreamMessage`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#streammessage), [`ToolActivity`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#toolactivity), [`Reasoning`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#reasoning), [`MessageActions`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#messageactions), [`PromptSuggestions`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/data.md#promptsuggestions)

**[Foundation components](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md)** (23): [`Button`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#button), [`Card`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#card), [`CardHeader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#cardheader), [`CardTitle`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#cardtitle), [`CardDescription`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#carddescription), [`CardContent`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#cardcontent), [`CardFooter`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#cardfooter), [`Badge`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#badge), [`Alert`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#alert), [`Progress`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#progress), [`Spinner`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#spinner), [`Avatar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#avatar), [`Separator`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#separator), [`Label`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#label), [`Input`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#input), [`Textarea`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#textarea), [`Field`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#field), [`FieldError`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#fielderror), [`Checkbox`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#checkbox), [`Switch`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#switch), [`Tabs`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#tabs), [`Icon`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#icon), [`LumenTheme`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/foundation.md#lumentheme)

**[Inputs](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md)** (29): [`AmountField`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#amountfield), [`Autocomplete`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#autocomplete), [`CharacterCount`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#charactercount), [`CheckboxCard`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#checkboxcard), [`CheckboxGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#checkboxgroup), [`ChoiceList`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#choicelist), [`Combobox`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#combobox), [`ErrorSummary`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#errorsummary), [`FieldGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#fieldgroup), [`Form`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#form), [`FormActions`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#formactions), [`FormSection`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#formsection), [`InlineEdit`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#inlineedit), [`InputGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#inputgroup), [`InputOTP`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#inputotp), [`ListBox`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#listbox), [`Mentions`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#mentions), [`NativeSelect`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#nativeselect), [`NumberField`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#numberfield), [`PasswordField`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#passwordfield), [`RadioCard`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#radiocard), [`RadioGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#radiogroup), [`SearchField`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#searchfield), [`SeatMap`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#seatmap), [`Segmented`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#segmented), [`Select`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#select), [`SettingsRow`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#settingsrow), [`Slider`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#slider), [`TagGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/inputs.md#taggroup)

**[Layout components](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md)** (25): [`Accordion`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#accordion), [`AspectRatio`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#aspectratio), [`Collapsible`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#collapsible), [`Container`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#container), [`Direction`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#direction), [`FeatureGrid`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#featuregrid), [`Hero`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#hero), [`PageHeader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#pageheader), [`Prose`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#prose), [`SectionHeader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#sectionheader), [`Stack`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#stack), [`Grid`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#grid), [`Steps`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#steps), [`Toolbar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#toolbar), [`VisuallyHidden`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#visuallyhidden), [`Watermark`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#watermark), [`WorkspacePanel`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#workspacepanel), [`Affix`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#affix), [`ScrollArea`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#scrollarea), [`Resizable`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#resizable), [`GradientDivider`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#gradientdivider), [`Carousel`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#carousel), [`KanbanBoard`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#kanbanboard), [`KanbanColumn`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#kanbancolumn), [`MessageScroller`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/layout.md#messagescroller)

**[Motion components](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md)** (64): [`DotField`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotfield), [`DotSurface`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotsurface), [`DotVeil`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotveil), [`DotStatus`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotstatus), [`DotBorder`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotborder), [`DotBurst`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotburst), [`DotConstellation`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotconstellation), [`DotDrawing`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotdrawing), [`DotScroll`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotscroll), [`DotCounter`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotcounter), [`DotDissolve`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotdissolve), [`DotMagnet`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotmagnet), [`DotPageTransition`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotpagetransition), [`DotPoster`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotposter), [`DotReadingProgress`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotreadingprogress), [`DotReveal`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotreveal), [`DotScramble`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotscramble), [`DotTicker`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotticker), [`DotTypography`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dottypography), [`DotScene`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotscene), [`DotSequence`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotsequence), [`DotGeometry`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotgeometry), [`DotAudio`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotaudio), [`DotPhysics`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotphysics), [`DotIllustration`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotillustration), [`DotGradient`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotgradient), [`DotSignature`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotsignature), [`AnimationTimeline`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#animationtimeline), [`KeyframeEditor`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#keyframeeditor), [`GradientEditor`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#gradienteditor), [`CanvasToolbar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#canvastoolbar), [`PresetGallery`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#presetgallery), [`DotSpectrum`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotspectrum), [`DotTrail`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dottrail), [`DotTransition`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dottransition), [`DotCursor`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotcursor), [`DotMorph`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotmorph), [`DotText`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dottext), [`DotShape`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotshape), [`DotImage`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotimage), [`DotProgress`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotprogress), [`DotGlobe`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotglobe), [`DotFlow`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotflow), [`DotChart`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotchart), [`DotWave`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#dotwave), [`Thread`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#thread), [`VoiceRecorder`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#voicerecorder), [`MotionToggle`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#motiontoggle), [`Particles`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#particles), [`ScrollReveal`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#scrollreveal), [`RevealGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#revealgroup), [`VisualEffect`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#visualeffect), [`Marquee`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#marquee), [`Parallax`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#parallax), [`ViewProgress`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#viewprogress), [`MotionGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#motiongroup), [`TextRoll`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#textroll), [`SplitText`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#splittext), [`AnimatedNumber`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#animatednumber), [`Backdrop`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#backdrop), [`Graphic`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#graphic), [`AnimatedLogo`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#animatedlogo), [`AnimatedPortrait`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#animatedportrait), [`Illustration`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/motion.md#illustration)

**[Navigation](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md)** (33): [`AppHeader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#appheader), [`BackToTop`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#backtotop), [`Breadcrumb`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#breadcrumb), [`ButtonGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#buttongroup), [`ButtonLink`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#buttonlink), [`Command`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#command), [`ContextNavigation`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#contextnavigation), [`CopyButton`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#copybutton), [`HeadingAnchor`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#headinganchor), [`LanguageToggle`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#languagetoggle), [`Link`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#link), [`LoadMore`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#loadmore), [`Menubar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#menubar), [`NavigationMenu`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#navigationmenu), [`PageNav`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#pagenav), [`Pagination`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#pagination), [`SelectionBar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#selectionbar), [`ShareLinks`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#sharelinks), [`Sidebar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#sidebar), [`SidebarItem`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#sidebaritem), [`SidebarTrigger`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#sidebartrigger), [`SiteFooter`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#sitefooter), [`SiteFooterGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#sitefootergroup), [`Banner`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#banner), [`SiteHeader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#siteheader), [`SkipLink`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#skiplink), [`SpeedDial`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#speeddial), [`Stepper`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#stepper), [`Anchor`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#anchor), [`SwipeCard`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#swipecard), [`ThemeToggle`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#themetoggle), [`Toggle`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#toggle), [`ToggleGroup`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/navigation.md#togglegroup)

**[Overlay components](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md)** (28): [`Callout`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#callout), [`Empty`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#empty), [`ErrorState`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#errorstate), [`StatusDot`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#statusdot), [`Skeleton`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#skeleton), [`RouteProgress`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#routeprogress), [`ScrollProgress`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#scrollprogress), [`Toast`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#toast), [`ToastViewport`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#toastviewport), [`Dialog`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialog), [`DialogHeader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialogheader), [`DialogTitle`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialogtitle), [`DialogBody`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialogbody), [`DialogFooter`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialogfooter), [`DialogClose`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialogclose), [`DialogForm`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dialogform), [`AlertDialog`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#alertdialog), [`Sheet`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#sheet), [`Drawer`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#drawer), [`SearchDialog`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#searchdialog), [`SearchDialogTrigger`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#searchdialogtrigger), [`DropdownMenu`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#dropdownmenu), [`ContextMenu`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#contextmenu), [`Popover`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#popover), [`HoverCard`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#hovercard), [`Tooltip`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#tooltip), [`Popconfirm`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#popconfirm), [`Tour`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/overlays.md#tour)

**[Pickers and structured editors](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md)** (11): [`Calendar`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#calendar), [`ColorPicker`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#colorpicker), [`DatePicker`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#datepicker), [`DateRangePicker`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#daterangepicker), [`TimeField`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#timefield), [`FileUpload`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#fileupload), [`Transfer`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#transfer), [`Cascader`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#cascader), [`TreeSelect`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#treeselect), [`PhoneInput`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#phoneinput), [`RichTextEditor`](https://github.com/santi020k/lumen/blob/main/packages/dioxus/docs/components/pickers.md#richtexteditor)

<!-- END:generated-components -->

### Summary charts

The `lumen_dioxus::summary_charts` module holds static dashboard summaries: `WaffleChart`,
`SlopeChart`, `DataLegend`, `RadarChart`, `Treemap`, `ColorScale`, `GaugeChart`, `ProgressRing`, and
`MetricComparisonCard`. They port the shared models in
`packages/core/src/{summary-chart-model,radar-treemap,radial}.ts`. Each chart writes its values as
visible text and shows a status message for empty or invalid data. The charts need only
`LumenStyles`. On Dioxus Native, SVG marks get literal paints from the nearest `LumenTheme`.

```rust
use dioxus::prelude::*;
use lumen_dioxus::summary_charts::*;

#[component]
fn Traffic() -> Element {
    let channels = vec![SummaryDatum::new("Search", 48.0), SummaryDatum::new("Direct", 32.0)];

    rsx! {
        WaffleChart { label: "Visits per 100", data: channels.clone() }
        Treemap { label: "Traffic sources", data: channels }
        ProgressRing { label: "Completed", value: 18.0, max: 24.0 }
    }
}
```

## Behavior and accessibility

- **Controlled or uncontrolled.** Stateful components accept a controlled value (`value`, `checked`,
  `open`) or a default (`default_value`, `default_checked`, `default_open`) and report changes
  through `on_value_change`-style handlers, like the React adapter.
- **Keyboard.** Tabs, menus, listboxes, grids, sliders, and trees follow the WAI-ARIA patterns:
  arrow keys, Home and End, typeahead where Lumen web has it, and Escape to dismiss. Keyboard paths
  run in Rust on every renderer.
- **Focus.** On web, desktop, and mobile, roving focus moves DOM focus and dialogs and menus move
  focus in and back to their trigger. Dioxus Native does not report mounted elements yet, so there
  the roving tab stop updates but DOM focus stays where the user put it. Repeated arrow presses in
  `Tabs` continue from the selected tab even when the original trigger still receives the keys.
- **Ids.** Components that link labels, descriptions, and panels generate stable ids with
  `hooks::use_unique_id`; pass your own `id` to control them. Generated ids come from a process-wide
  counter, so server rendering supports static HTML but not hydrating that HTML in the browser
  (Dioxus fullstack); pass explicit ids where a page must hydrate.
- **Forms.** Custom controls render hidden inputs for their `name` and `value`, so native form
  submission keeps working.
- **Wide tables.** Set `scroll_cue: true` on `Table` to show a hint while the content overflows.
  Browsers and webviews update the hint when child components change rows, columns or cell text.
  Other renderers measure at mount, resize and render when supported. Server-rendered HTML starts
  with the hint hidden.
- **Floating panels.** Popovers, menus, selects, and tooltips render in the component tree with
  Lumen's absolute-positioning fallback. While a panel is open, a transparent `DismissLayer` closes
  it on an outside click.

Building your own components? `lumen_dioxus::hooks` (`use_unique_id`, `use_controllable`),
`lumen_dioxus::overlay` (`DismissLayer`, `is_escape`, `focus_element`), and
`lumen_dioxus::time::sleep` are public.

## Dioxus Native support

Dioxus Native renders Lumen's HTML and CSS with Blitz, without a webview. Every component renders,
and clicks, keys, and text input drive the same Rust state as on the web. Blitz 0.2, which ships
with Dioxus Native 0.7, has these limits:

- **Events and focus.** Blitz reports click, mouse, keyboard, and input events only: no pointer,
  hover, focus/blur, scroll, wheel, resize, double-click, submit, or mounted events. Hover cards
  and tooltips toggle on click. Carousel buttons disable at the bounds of native paging. Programmatic focus and focus
  restoration remain unavailable without mounted element handles. Drags (Resizable, Kanban, WorldMap, SwipeCard) use
  mouse events with approximate sizes, because elements cannot be measured; scroll-linked
  components (ScrollProgress, BackToTop, Anchor, Parallax, ViewProgress, MessageScroller, and
  VirtualList windowing) take controlled values or settle in a static state.
- **SVG.** Blitz draws inline SVG as an isolated image. Every built-in SVG chart embeds dimensions
  and literal paint attributes on Native, including line patterns, annotations, and heatmap colors.
  Colors follow the nearest `LumenTheme` through scheme and preset changes, defaulting to light
  with the Default preset. Within `LumenTheme`, icons use the theme ink or the enclosing
  `Button` or `ButtonLink` foreground. For custom colors, pass the same `ThemeBuilderTokens`
  to `native_svg_palette` and `theme_builder_style`. Literal HSL triples such as
  `tokens.set("chart-series-1", "215 82% 45%")` override the corresponding preset colors.
  Blitz cannot infer arbitrary CSS overrides, responsive SVG rules or animations.
  SVG marks cannot receive clicks.
  Use the chart's action menu, legend, or data table to explore individual values.
  Click a chart summary or press Enter or Space to open its table or action menu.
- **Check controls.** Checkbox, Switch, and the controls built on them render as
  `<button role="checkbox">` and `<button role="switch">` with `aria-checked` on every renderer,
  because Blitz ignores `appearance: none` on native inputs. A named, checked control renders a
  hidden input so forms still submit its value. On Native, dedicated child elements draw check
  marks and switch thumbs. Space and Enter toggle standalone checkboxes and switches.
- **Web platform APIs.** The clipboard, scroll observers, `contenteditable`, filling another
  element (the PromptSuggestions `target`), JavaScript regular expressions (the InlineEdit
  `pattern`), document keyboard shortcuts (the SearchDialog Ctrl+K and Command+K), and Rive
  animations have no Native equivalent. Components that need them use `dioxus::document::eval` on
  web, desktop, and mobile, and fall back to a documented state on Native: for example, CopyButton
  calls your `on_copy` handler instead, PromptSuggestions leaves the composer to your
  `on_suggestion_select` handler, InlineEdit leaves `pattern` unchecked, and SearchDialog opens
  only from its trigger. Dot canvases stay at their fallback, `Thread` draws no line,
  `DotGlobe` shows its routes as a list,
  `DotWave` disables its controls because there is no audio, `VoiceRecorder` keeps its fallback
  text, `DotStatus` shows a still pattern, and
  `MotionToggle` shares its state through `use_motion_toggle` instead of the document root.
- **Native widgets.** Blitz has no `<select>` popup, so `NativeSelect` does not open there; use
  `Select`. Color and time inputs fall back to text fields, and FileUpload needs Blitz's file input
  support and has no drag and drop.
- **Form looks.** Set `field_variant` and `label_placement` on `Form` itself. Native uses
  dedicated selectors because Blitz drops `:has()` and `@scope`. `FormSection` keeps its text
  above the fields because container queries don't apply.
- **Dismissal.** Blitz lays out `position: fixed` like `absolute`, so a `DismissLayer` covers only
  the nearest positioned ancestor and some outside clicks may not close a panel. Use the panel's
  close controls and documented keyboard paths; focus trapping, focus restoration, document-wide
  listeners, and top-layer positioning still depend on upstream renderer support.
- **Rendering.** Placeholders do not show, text truncation clips without an ellipsis, glass
  (`glass`) needs `backdrop-filter`, which Blitz draws only with its Skia renderer. Tab lists
  use a solid border and automatic width on Native.
- **Fonts.** Blitz has no font loader, so it draws the theme fonts only from the data URLs that the
  `fonts` feature embeds. Without the feature, text uses the system font.
- **Brand gradients.** Aura's gradient is a plain three-stop `linear-gradient`, and its glow
  elevation is made of box shadows; Blitz draws both. A renderer that can't draw the gradient shows
  the solid brand color underneath.

Each component's reference lists its renderer notes.

## Versioning

`lumen-dioxus` shares the Lumen major with every published Lumen package and follows semantic
versioning within it ([shared major versions](https://github.com/santi020k/lumen/blob/main/CONTRIBUTING.md#shared-major-versions)).
7.x targets Dioxus 0.7 and Lumen 7 styles. The minimum supported Rust version is 1.88.
See the [changelog](https://github.com/santi020k/lumen/blob/main/packages/dioxus/CHANGELOG.md).

## Development

From the repository root:

```sh
pnpm run generate:dioxus-css        # rebuild assets/lumen.css and lumen-fonts.css
pnpm run generate:dioxus-icons      # rebuild the icon constants and notices
pnpm run generate:dioxus-fixtures   # rebuild lumen-react markup fixtures (needs built packages)
pnpm run generate:dioxus-docs       # rebuild doc example tests, site data, and this component list
pnpm run check:dioxus-coverage      # every registry component has a Dioxus component
```

From `packages/dioxus`:

```sh
cargo test --features brand-icons          # unit, parity, documentation, and doc tests
cargo test --features fonts --test styles  # the stylesheets with the opt-in fonts
cargo clippy --all-targets -- -D warnings
```

Inside the Lumen repository, point `CARGO_TARGET_DIR` outside the checkout (or run `cargo clean`
before committing): the repository's lint hook stops at its directory scan limit when
`packages/dioxus/target` grows large.

`assets/lumen.css`, `assets/lumen-fonts.css` and the icon modules are generated; edit the
canonical sources instead. The parity tests in `tests/parity_*.rs` render each component with
Dioxus SSR and compare it with the lumen-react fixture, so both adapters keep producing the markup
Lumen's CSS expects. Releases follow the
[release runbook](https://github.com/santi020k/lumen/blob/main/docs/dioxus-release.md).

### Compare the gallery in Chromium and Blitz

The manual **Dioxus gallery comparison** workflow runs an unpublished tool in
[`packages/dioxus/visual`](https://github.com/santi020k/lumen/tree/main/packages/dioxus/visual).
It captures the first instance of each selector in `targets.json` from the shared gallery.
The initial set covers 15 controls, surfaces and charts. To run it locally from the repository
root, install the workspace dependencies and use a Vulkan or Metal device supported by Vello.

```sh
pnpm exec playwright install chromium
work="$(mktemp -d)"
export CARGO_TARGET_DIR="$work/target"
cargo run --locked --manifest-path packages/dioxus/visual/Cargo.toml -- "$work/gallery"
```

The tool uses Dioxus SSR in Chromium and a headless Dioxus Native document painted by Blitz
and Vello. Both use a light 1280 × 1024 viewport at scale 1, a local Inter face, disabled
animations and no external resources. The workflow uses software Vulkan. These captures cover
initial appearance only. Review interactions, glass and the macOS GPU separately.

Each component gets a Chromium PNG, a Blitz PNG and a diff PNG. The tool aligns their top-left
corners and compares exact RGBA values without resizing. Pixels only present on one side count
as changed. The ratio in `report.json` divides changed pixels by the union of both rectangles.
Missing, blank or invalid captures fail the run. By default, differences are reported without a
pass or fail decision.

To enforce limits, review repeated reports from the same environment. Set the workflow's
`limits` input or the local `LUMEN_GALLERY_LIMITS` environment variable to a JSON object mapping
every target name to its reviewed maximum ratio in `[0, 1)`. A missing or unknown name is an
error. Exceeding any limit fails after writing the full report. The workflow retains the PNGs
and report for 14 days.

## License

[MIT](https://github.com/santi020k/lumen/blob/main/LICENSE). The fonts behind the `fonts` feature
use the SIL Open Font License ([FONT_NOTICES.md](https://github.com/santi020k/lumen/blob/main/packages/dioxus/FONT_NOTICES.md))
and the icons use the ISC and CC BY 4.0 licenses
([THIRD_PARTY_NOTICES.md](https://github.com/santi020k/lumen/blob/main/packages/dioxus/THIRD_PARTY_NOTICES.md)).

Made by [Santiago Molina](https://santi020k.com).
