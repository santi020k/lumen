# Lumen Design System

## Choose a web composition

Start with the content people came for. Follow the brief, supplied references and existing
product language. When the design is open, sketch contrasting reading orders in a few words.
Choose one before implementation. Keep the same data, actions and palette while comparing.

For a new visual direction, [study the site and write a brief](design-brief.md) when useful.
The [design playground](https://lumen.santi020k.com/guides/design-playground) lets you compare
seven directions and export a Markdown brief. Adapt the hierarchy to the task. Keep the choice
of theme, palette and density independent.

The [layout guide](https://lumen.santi020k.com/guides/design-with-lumen) uses the same three
photographs, times and titles for three tasks.

| Reader's task          | Wide layout                                       | Narrow layout                               |
| ---------------------- | ------------------------------------------------- | ------------------------------------------- |
| Follow a field journal | One lead photo with two smaller entries alongside | Lead photo first, then two compact entries  |
| Compare photographs    | Equal frames in a Grid with aligned captions      | Keep each full frame with its caption       |
| Find a shot by time    | Ruled rows with aligned times and linked titles   | Put time above the title beside a thumbnail |

Change what leads, what gets space and how repeated items line up. If two options still look
identical with color removed, try a different grouping or scale. For a festival, for example,
an opening act can lead a poster while start times lead a schedule. In an order workspace,
packing staff may need a queue grouped by dispatch time. A support agent needs the same orders
organized around customer lookup and the selected order's history. Keep the navigation and
controls familiar in both views.

Use Hero for a single introduction, PageHeader for a working view and SectionHeader for groups.
An equal grid helps comparison. A continuous list makes scanning easier. Use a Card when the
object needs its own boundary. Keep layout CSS local to the composition, using public parts and
custom properties from the installed version. Keep DOM and focus order meaningful as columns fold.
Choose preset typography and density after the hierarchy reads clearly, then tune semantic colors.

For a storefront, give the product a clear silhouette. Keep decorative dots behind the
photograph and leave quiet space around the price and action. On phones, crop the backdrop
first and keep the subject intact. In a working view, reserve motion for a change the user
needs to follow, such as a pending save resolving into its result.

For a Dot Studio composition, use `DotScene` or `DotSequence`. In Astro and React 7.2, pass the
project to `config`. Use `paused` to freeze the current frame or `position` from 0 to 1 to hold
a specific point across layers. Compare the same position before and after a layout change.
Keep meaningful titles and actions outside the decorative scene.

## Semantic Color Contract

Use these public tokens:

| Role             | Tokens                                                 |
| ---------------- | ------------------------------------------------------ |
| Base             | `canvas`, `surface`, `surface-muted`, `surface-strong` |
| Text             | `ink`, `ink-soft`, `ink-muted`                         |
| Border           | `line`                                                 |
| Primary action   | `brand`, `brand-solid`, `brand-soft`                   |
| Secondary accent | `accent`                                               |
| Status           | `success`, `warning`, `danger`                         |

In CSS, consume tokens through `hsl(var(--token))`, for example:

```css
.product-panel {
  border: 1px solid hsl(var(--line));
  background: hsl(var(--surface));
  color: hsl(var(--ink));
}
```

Override the semantic variables at a theme boundary rather than styling every component
individually. Keep foreground/background contrast valid in both light and dark modes.

## Composition Principles

- The selective foundation provides Lumen light and dark. From your web adapter, import
  `styles/themes/paper.css` for the optional web reading palette,
  `styles/themes/luminous.css`, `styles/themes/voltage.css` or `styles/themes/signal.css` for the
  Luminous, dense Voltage or expressive Signal product themes, which self-host their fonts,
  `styles/themes/classic.css` for the opt-in Classic theme that keeps the Lumen 5 default look with
  Montserrat, `styles/themes/studio.css` for the dense, quiet Studio theme for pro tools (pure grays,
  ink actions, one blue for selection, flat bordered surfaces and 32px controls on fine pointers),
  `styles/themes/mono.css` for v7's square controls, flat cards and JetBrains Mono,
  `styles/themes/aura.css` for the bright Aura theme for AI products, developer tools and launch pages
  (Geist, `glow` elevation and a violet-to-blue gradient on filled brand surfaces),
  `styles/themes/dots.css` for Dots (orange actions, pill controls and dotted progress tracks),
  `styles/themes/santi020k.css` for the docs palette and branded Code, or
  `styles/effects/glass.css` for glass surfaces. Full `styles.css` includes every appearance.

- For product colors in Lumen 6 or 7, generate a palette with `createLumenPalette` from
  `@santi020k/lumen-core`, emit it with `exportLumenPaletteCss`, and apply it with
  `data-lumen-palette` on top of any preset. Lumen 6 removed the Field, Clay and KinJar themes and the color-only Studio preset; Studio returns as a product theme and Santi020k Mono remains available. Start from `lumenPaletteStarters` (`field`, `clay`, `kinjar`, `studio`)
  instead of recreating their colors by hand. From Lumen 7.2, `lumen theme import <brand.json>
  --dry-run` turns a brand color file into the same palette stylesheet and reports contrast pairs
  that need review in light and dark.

- Don't paint gradients on controls by hand. The default look and every theme except Aura keep solid
  fills. For a gradient brand, pass `brandGradient: { to, via?, angle? }` to `createLumenPalette`, or
  set `--ui-brand-fill`, the one public gradient property, to a full `<image>`. Filled brand surfaces
  (primary and default Button, default Badge, checked Switch, Progress, Meter, ScrollProgress,
  RouteProgress, the SpeedDial trigger and selected Calendar days) layer it over `--brand-solid`;
  high contrast and forced colors fall back to the solid fill. Keep `--on-brand` at 4.5:1 along the
  whole gradient.

- From v4, choose `default` or `glass` through `data-lumen-preset` on a web theme boundary. Lumen 4
  and 5 also offered a color-only `studio` preset. Since Lumen 6, `studio` selects the Studio product
  theme. Keep the light/dark scheme independent with `data-lumen-scheme`.
  Preset changes preserve application state. Retrieve the matching installed contract before using
  these attributes; native adapters use their documented theme APIs.

- Establish hierarchy with spacing, alignment, weight, and content grouping before adding effects.
- Keep primary actions visually dominant and destructive actions unmistakable.
- Use `surface-muted` to group supporting content and `surface-strong` sparingly for emphasis.
- Use borders to clarify structure. Use shadows and large radii only when they explain elevation.
- Use `glass`, `glass="subtle"`, or `glass="strong"` only where the selected component exposes the
  public glass contract. Keep dense reading and form surfaces opaque when translucency hurts clarity.
- Reuse spacing and alignment patterns across a screen; avoid one-off offsets.
- Provide responsive behavior based on content pressure, not arbitrary device labels.
- Respect reduced-motion preferences and keep transitions short and functional.

## Content flow

- For Astro, React, and Elements, retrieve complete content-flow-header/settings/list/actions
  recipes with `lumen_get_recipe`. Recipe starters are not Rust or native examples; compose those
  targets from their public component contracts.
  Container gutters grow from group to section spacing; avoid a second page padding.
  Reading blocks trim outer child margins. Card allows overlays and focus to extend beyond its
  border; use AspectRatio to clip media. Wire recipe actions and replace sample IDs for repeats.

- Retrieve spacing and spacingRoles through `lumen_get_tokens` before choosing layout values; omit
  its `theme` unless you are applying one.
- Stack and Grid own sibling gaps; surfaces own padding; Field owns label/control/feedback spacing.
  Do not add child margins on top of a gap. Use related for closely related controls, group for
  separate groups, section for major sections and page between page bands such as a hero and the
  section after it. The default is group (16px); page grows from 48px to 96px on the web.
- Size gaps follow the canonical scale: xs=4, sm=8, md=12, lg=16, xl=24, 2xl=32, 3xl=48, 4xl=64,
  5xl=96. Web variables use rem. The inset role is a padding token, not a gap prop.
- Size text with type roles, never literal font sizes: display, headline, title, title-sm, lead,
  body, body-md, body-sm, label, caption and micro. Use `Typography variant="<role>"` around the
  heading or paragraph the outline needs, or `var(--ui-text-<role>)` in CSS. Use one display or
  headline per page; `--ui-font-heading` sets the heading face.
- Use Card parts and nested Stack for body groups. Card owns part spacing, omits empty/hidden
  parts from layout and wraps footer actions. Choose compact, comfortable or spacious density.
- Root `data-ui-density` is separate: unset is the default, and its "comfortable" is a step larger
  (44px controls everywhere). Map an app's "Comfortable" or "Default" setting to unset.
- Keep text rhythm inside Prose or Typography. Avoid another gap for the same text relationship.
- Verify long translated labels, enlarged text, optional sections and error messages at phone and
  desktop widths in both themes. Keep page gutters in one outer Container.

## Borders and rounded compositions

Before styling a composed surface, identify which element owns each visible boundary.

- Let one container own each outer border and radius. Content flush against that container
  should not repeat its rounding. Lumen `Image` defaults to `radius="lg"`; use
  `<Image radius="none" ... />` when placing it directly below a header inside a rounded frame.
  Keep standalone image rounding when appropriate.
- Use one divider between attached sections rather than overlapping full borders.
- Inset surfaces separated by padding can own their borders and radii. Account for the inset
  so the inner and outer curves align instead of blindly applying the same radius.
- Clip artwork at its frame. Avoid applying clipping to an entire interactive surface when
  it would cut off focus rings, shadows, or overlays.
- Inspect the rendered shared edges at phone and desktop widths in light and dark themes.
  Check for rounded gaps, doubled borders, and clipped keyboard focus.

## Accessibility and Product States

- Associate every field with a visible label or an equivalent accessible name.
- Preserve logical heading order and landmark structure.
- Keep focus visible and return focus after dismissing overlays.
- Give icon-only controls a clear pointer target and an accessible label.
- Do not rely on color alone for selection, validation, or status.
- Design loading, empty, error, success, disabled, selected, and destructive states when relevant.
- Use `AlertDialog` or confirmation patterns only for consequential actions; avoid confirmation
  friction for safe, reversible changes.

## Review Smells

Revise interfaces that show these patterns:

- hardcoded brand hex values alongside Lumen tokens;
- hand-built buttons, fields, dialogs, or menus that duplicate a Lumen primitive;
- excessive cards nesting every piece of content;
- several equal-weight primary actions;
- glass on every surface;
- emoji used as functional icons;
- placeholder charts or metrics unrelated to the product;
- hover-only cues or interactions with no keyboard path;
- desktop-only fixed widths that force horizontal scrolling;
- visual polish that removes labels, context, or status feedback.
