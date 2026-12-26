# Styling contract

Lumen customization follows a stable order:

1. component props and semantic tokens;
2. documented component custom properties;
3. stable `[data-slot]` roots and compound parts;
4. the public `class` or `className` escape hatch;
5. undocumented `.ui-*` implementation selectors.

The exported `lumenStylingContracts` record in `@santi020k/lumen-core` is authoritative. Every
listed hook has `stability: "stable"` and is shared by Astro, React, and Elements. `lumen doctor`
uses the same record when it audits consumer CSS.

## Frame borders and corners

Assign an outer border and corner clipping to one frame. AspectRatio, CoverImage, DeviceFrame,
ImageComparison, MediaViewport, and the media part of MediaThumbnail flatten their media's inner
corners. This includes optimized `picture` content and public Image children, regardless of the
order selective component styles load. Set the outer frame's geometry rather than adding another
rounded border to flush media. Standalone Image still owns its `radius` prop. Image wrappers
pass their radius and fit to a native `img` child. AspectRatio fills optimized picture content
without replacing an Image child’s explicit fit mode.

Card keeps overflow visible for focus rings and overlays. Put clipped media inside a dedicated
frame; do not clip an entire interactive Card. Keep padded, independently bordered surfaces inset.

Prose preserves the borders, spacing, captions, and media corners of Lumen figure components.
Editorial figure framing applies to authored article figures. Use `Image radius="none"` inside
those native figures so the article frame owns the shared image/caption edge. Prose's native-link
focus treatment does not replace public Link or ButtonLink geometry.

## Foundational variables

| Component         | Stable custom properties                                                                                                                     |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Button            | `--ui-button-font-size`, `--ui-button-font-weight`, `--ui-button-gap`, `--ui-button-min-height`, `--ui-button-padding`, `--ui-button-radius` |
| Card              | `--ui-card-gap`, `--ui-card-padding`, `--ui-card-section-gap`                                                                                |
| CodeTabs          | `--ui-code-tabs-list-padding`, `--ui-code-tabs-tab-padding`                                                                                  |
| ContextNavigation | `--ui-context-navigation-gap`, `--ui-context-navigation-min-height`, `--ui-context-navigation-padding`                                       |
| Hero              | `--ui-hero-gap`, `--ui-hero-padding-block`, `--ui-hero-title-measure`, `--ui-hero-title-size`                                                |
| Link              | `--ui-link-font-weight`, `--ui-link-underline-offset`                                                                                        |
| NavigationMenu    | `--ui-navigation-menu-gap`, `--ui-navigation-menu-item-padding`                                                                              |
| Sidebar           | `--ui-sidebar-gap`, `--ui-sidebar-padding`, `--ui-sidebar-width`                                                                             |
| Stat              | `--ui-stat-gap`, `--ui-stat-padding`                                                                                                         |
| Table             | `--ui-table-cell-padding`, `--ui-table-max-height`                                                                                           |
| ThemeToggle       | `--ui-theme-toggle-size`, `--ui-theme-toggle-icon-size`, `--ui-theme-toggle-glow-color`                                                      |

`CopyButton` exposes stable `copy-idle`, `copy-copied`, and `copy-error` parts
for visible state presentation. `Code` also exposes its documented color variables, including `--ui-code-bg`, `--ui-code-border`,
`--ui-code-copy-bg`, `--ui-code-fg`, `--ui-code-header-bg`, and `--ui-code-muted`.

## Form fields

Inputs, text areas, selects, date and phone fields, input groups and the other framed controls read
these variables. Set them on a form or any container to give its fields your own look. They take
precedence over [`fieldVariant`](form-controls.md#form-looks), which sets theme-aware defaults. Focus
and error colors keep working unless you replace them.

| Property                  | Styles                                                         |
| ------------------------- | -------------------------------------------------------------- |
| `--ui-field-bg`           | Field background                                               |
| `--ui-field-border-color` | Border at rest. Keep at least 3:1 contrast with the background |
| `--ui-field-border-width` | Border width, one value or four                                |
| `--ui-field-focus-shadow` | Focus ring. Keep it clearly visible in both color schemes      |
| `--ui-field-padding`      | Space at the start and end of the field                        |
| `--ui-field-radius`       | Corner radius                                                  |
| `--ui-field-shadow`       | Shadow at rest                                                 |

The layout components have their own: `--ui-field-group-border-color`, `--ui-field-group-radius`,
`--ui-form-section-padding`, `--ui-form-actions-background` and `--ui-choice-list-radius`.

## Type and rhythm

Component text reads its size from a shared type scale, so one override changes a role wherever
it appears. Each role also has a `--ui-text-<role>-leading` line height. Fluid roles grow with
their container's inline size between the two values.

| Size variable        | Default               | Used by                                               |
| -------------------- | --------------------- | ----------------------------------------------------- |
| `--ui-text-display`  | 36px, growing to 64px | Hero titles                                           |
| `--ui-text-headline` | 24px, growing to 36px | PageHeader titles                                     |
| `--ui-text-title`    | 18px, growing to 22px | SectionHeader titles                                  |
| `--ui-text-title-sm` | 18px                  | Card and Dialog titles                                |
| `--ui-text-lead`     | 17px, growing to 20px | Hero descriptions                                     |
| `--ui-text-body`     | 16px                  | Reading text and PageHeader descriptions              |
| `--ui-text-body-md`  | 15px                  | Callouts, navigation links, and supporting paragraphs |
| `--ui-text-body-sm`  | 14px                  | Control text, descriptions, and table cells           |
| `--ui-text-label`    | 13px                  | Compact controls, hints, and metadata                 |
| `--ui-text-caption`  | 12px                  | Badges, tooltips, eyebrows, and counts                |
| `--ui-text-micro`    | 11px                  | Chart ticks and dense annotations                     |

Themes can change the scale by overriding individual roles and their `-leading` values at a theme
boundary. Keep the roles in size order and check line wrapping at narrow widths. All components
share the same roles, so there is no separate theme multiplier.

```css
.editorial {
  --ui-text-display: clamp(2.5rem, 1.5rem + 5cqi, 5rem);
  --ui-text-body-sm: 0.9375rem;
}
```

ErrorState and WorkspacePanel use the title role. Rail panels and editorial second-level headings
use headline. HeadingAnchor steps from headline to body-sm, keeping its second level at least
0.125rem above title-sm. Large selects, phone fields and OTP segments keep a 1rem floor. Calendar
arrows and rating stars scale with body text at 1.25 times its size.

Inline code, editor headings and separators use `em` to follow surrounding text. SVG labels use
chart coordinates. Decorative marks, flags and wordmarks fit their artwork or container.

Headings in Hero, PageHeader, SectionHeader, Card, Dialog, ErrorState, Prose and Typography use
`--ui-font-heading`. Unset, they keep the face they inherit: `--ui-font` inside components and the
page's font inside Typography. Lumen leaves it unset except in Paper, which sets a serif. Set it to
pair a display face with the interface font:

```css
:root {
  --ui-font-heading: Georgia, "Times New Roman", serif;
}
```

Page bands use `--ui-space-page`: `3xl` (48px) on phones, growing with the viewport to `5xl`
(96px). Hero's block padding and the `page` gap on Stack and Grid read it. The fixed `4xl` (64px)
and `5xl` steps are available for custom layouts.

## Stable parts

The foundational roots use `data-slot="button"`, `button-link`, `card`, `code`, `code-tabs`, `copy-button`, `link`,
`context-navigation`, `navigation-menu`, `sidebar`, `stat`, `table`, and `theme-toggle`.

Card additionally exposes `card-header`, `card-title`, `card-description`, `card-content`, and
`card-footer`. ContextNavigation exposes `context-navigation-context`. Stat exposes `stat-label`,
`stat-value`, `stat-description`, `stat-icon`, and `stat-trend`.

Timeline exposes `timeline`, `timeline-item`, `timeline-item-tail`, `timeline-item-dot`, and
`timeline-item-content`. Astro and React expose item parts through `TimelineItem`; Elements decorates
native `li` children of `lumen-timeline`, preserving their DOM nodes and an optional `slot="dot"`
child. `defineLumenTimeline` from `@santi020k/lumen-elements/components/timeline` registers the
same constructor as full registration. Import `styles/components/timeline.css` with the foundation.

ThemeToggle's default icons expose `theme-toggle-sun` and `theme-toggle-moon`; Elements retains
consumer-supplied content and supplies the icon pair when empty. WorldMap exposes `world-map`,
`world-map-frame`, and `world-map-zoom-controls` (when zoom controls are enabled). These hooks let
consumers adjust presentation without replacing interaction markup or targeting private classes.

```css
[data-slot="card"] {
  --ui-card-padding: 1.5rem;
}

[data-slot="card-footer"] {
  justify-content: space-between;
}
```

Host overrides should live after Lumen styles or in Tailwind utilities. When Tailwind is present,
import Lumen's layer prelude first, Tailwind second, and Lumen styles third. The optional
`tailwind.css` export comes last and maps semantic colors to Tailwind v4 utilities using
`@theme inline`, preserving nested theme scopes. See the
[Tailwind guide](https://lumen.santi020k.com/docs/web/tailwind) for complete framework setup.

### Headers and hero composition

`Hero`, `PageHeader` and `SectionHeader` follow the active preset's heading face, weight and
tracking. Paper sets a serif `--ui-font-heading`. Set `headingLevel` in Astro and React, or the `heading-level`
attribute on Web Components, for document order. On Web Components, `heading-level` applies to the
title generated from the `heading` attribute; an authored title such as `data-slot="hero-title"`
keeps its own tag, so write the heading level you need in that markup. To change the visual
hierarchy, use `size="sm"` on a compact SectionHeader or scope the Hero properties to one instance.

```css
.journal-cover {
  --ui-hero-title-size: clamp(2.25rem, 1.5rem + 4cqi, 4.5rem);
  --ui-hero-title-measure: 15ch;
  --ui-hero-padding-block: var(--ui-space-section);
  --ui-hero-gap: var(--ui-space-xl);
}
```

Apply `journal-cover` to the Hero root. The title uses the Hero's container width. Its default
maximum line length is `20ch` in split layout and `22ch` when centered. The gap separates the
copy and aside. Split layouts stack below a container width of `64rem`.

Each root has a matching `data-slot` prefix of `hero`, `page-header` or `section-header`. All three
expose `-content`, `-eyebrow`, `-title`, `-description`, `-actions` and `-body` parts. For example,
`[data-slot="hero-title"]` selects the heading. Hero also exposes `hero-footnote` and `hero-aside`.
The two headers expose `-leading`, and SectionHeader adds `section-header-count`.

### Phone fields

`PhoneInput` owns one continuous frame with `data-slot="phone-input"`, the compact selector at
`data-slot="phone-country"`, and `data-slot="country-flag"` artwork. Use `--ui-phone-height`,
`--ui-phone-padding`, and `--ui-phone-country-gap` to tune sizing without hiding or replacing native
controls. Default sizes are 40, 44, and 48 pixels. The number text uses body with a 1rem minimum to
avoid mobile focus zoom. Disabled and read-only states lock the country selector. Error borders, messages,
and focus indicators remain synchronized. `CountryFlag` and `PhoneNumber` share the same artwork.

Astro and React `id` targets the number input; Elements use `input-id`. Pass native attributes through
Astro/React `inputProps`, and use React `inputRef` for form integration. Remove application flag
overlays and DOM patches when adopting v4. Country menus retain native platform selection behavior.
