# Brand Guidelines

Lumen UI is a production-ready primitive system with a precise, tactile, editorial character.
Strong typography and intentional composition establish its identity; restrained materials and
responsive interaction make it feel polished. Expression should serve the content and task.

## Positioning

- An open-source UI library built for AI-assisted development of accessible web and native interfaces.
- Reusable components, precise API guidance, and focused context for coding agents.
- Describe token efficiency as a design goal; publish savings only with a reproducible comparison
  and its model, tasks, quality checks, and limitations. Follow [the claim ledger](marketing/STRATEGY.md).
- Multi-framework primitives with Astro as the reference implementation.
- Standalone CSS that renders without consumer Tailwind configuration.
- Practical defaults for real product interfaces, docs, tools, and dashboards.
- Small primitives that compose well instead of heavy opinionated page templates.

## Voice

Write like a careful engineer explaining a useful tool.

- Clear over clever.
- Specific over broad.
- Confident but not loud.
- Helpful without explaining too much.
- Short examples before long theory.

Avoid hype-heavy phrases, vague claims, and repeated descriptions of the same package architecture.
Link to the root README or package README when the reader needs setup context.

## Visual System

The shared token vocabulary is the brand contract:

| Role                 | Tokens                                                 |
| -------------------- | ------------------------------------------------------ |
| Base surfaces        | `canvas`, `surface`, `surface-muted`, `surface-strong` |
| Text                 | `ink`, `ink-soft`, `ink-muted`                         |
| Borders              | `line`                                                 |
| Action color         | `brand`, `brand-solid`, `brand-soft`                   |
| On-color foregrounds | `on-brand`, `on-danger`                                |
| Secondary accent     | `accent`                                               |
| Status               | `success`, `warning`, `danger`                         |

Default Lumen 6 uses cool near-white surfaces in light mode and graphite surfaces in dark mode.
Primary actions use flat ink fills with a contrasting foreground; violet identifies links, focus,
selection, and chart emphasis. Secondary actions use a quiet tint, and destructive tone retains
its semantic red independently of prominence. Inter is self-hosted from the shared font catalog.
Controls use compact rounded rectangles; larger content surfaces use more generous corners.
Establish separation with spacing and tonal grouping first, then fine borders where an edge
explains containment or interaction. Filled actions carry a 1px tactile edge and a contact shadow;
outline, secondary and ghost controls stay flat. Elevation uses layered contact and ambient
shadows, and dark mode lights the top edge of raised surfaces instead of deepening the shadow.
Avoid gradients and drop shadows on other ordinary controls.

The gradient rule covers the default look and every theme except Aura. Aura is the deliberate
exception: its violet-to-blue gradient appears only on filled brand surfaces, such as primary
buttons, checked switches and progress bars, and never on text, borders, focus rings, outline or
ghost controls, or status tones. A generated palette can opt into the same treatment with
`brandGradient`; see [brand gradient fills](appearance-presets.md#brand-gradient-fills).

Lumen Classic is the opt-in previous identity: warm paper, deep cyan/teal actions, Montserrat,
and 6/10/12px corners. Use `data-lumen-preset="classic"` to retain that appearance.

These are the default foundations, not a docs-only preset. The same semantic palette and font
mapping reach the web and native adapters. Paper, Luminous, Voltage, Signal, Classic, Studio, Aura, Dots
and the santi020k themes retain their separate identities. Product colors come from generated palettes
rather than new color-only themes; see [custom palettes](appearance-presets.md#custom-palettes).
The docs shell follows the selected Lumen typography; santi020k modes retain Theme 4 typography.

## Logo

Use the Open light mark: a geometric lowercase `lu` monogram with rounded terminals and one warm
point of light. Keep the tile free of an inner border. Pair the contained
mark directly with the `lumen ui` wordmark when the brand needs to be explicit; do not add a divider
or repeat the monogram as text. In tight spaces, the mark can stand alone with an accessible label.

Do not redraw the mark from memory or substitute live text. Use the path-based implementation in
`apps/docs/src/components/LumenLogo.astro` or the exported `logo.svg`, `icon.svg`, and favicon assets.

Pair the mark with the path-based Manrope wordmark and keep product UI copy in the app sans face.
The `lumen` lettering uses weight 650; the baseline-aligned `ui` suffix uses weight 550 at half the
wordmark's type size, with a muted foreground color. Preserve the approved optical spacing and the
mark's 6.5-unit strokes on its 64-unit canvas. Manrope's license lives in `fonts/manrope/OFL.txt`.

The canonical web exports are `apps/docs/public/icon.svg` and `apps/docs/public/logo.svg`.
After changing them, run `pnpm --filter @santi020k/lumen-docs run generate:brand-assets` to refresh
favicons, web app icons, and plugin copies. Keep `LumenLogo.astro`, the README artwork, device-frame
wallpaper, and `apps/store-assets/` sources aligned with those exports. Run
`pnpm run playground:store-assets` for native app artwork; regenerate current social and Figma listing
images with their existing generators. Historical release and campaign artwork remains unchanged.

## Lu mascot

Lu is Lumen’s calm, curious guide on Lumen-owned surfaces: the docs, community pages, starters,
and santi020k projects built on Lumen. It is a lantern with a rounded ivory shell, cyan feet and
trim, a softly lit face, and one warm amber flame. Preserve the approved 2.5D artwork, proportions,
palette, and silhouette. Lu is brand artwork, not a UI primitive. It complements the logo and
never replaces it.

| State       | Meaning                                                                           | Motion                                 |
| ----------- | --------------------------------------------------------------------------------- | -------------------------------------- |
| Idle        | A calm presence.                                                                  | A gentle breath and blink.             |
| Thinking    | Searching, working, or unsure: an empty search, a lost page, waiting on an agent. | A small tilt with a cheek touch.       |
| Celebration | A real, completed success the user caused.                                        | One happy hop, played once, then idle. |

- Show one Lu per view: up to about 64px inside a UI state, and up to about 160px on a full-page
  state such as a 404.
- Prefer a still pose. Animate only when the user can pause it, and honor reduced motion.
- Let product text carry the status; Lu only supports it. Mark Lu decorative (empty `alt` or
  `aria-hidden`) when nearby text says the same thing, and give it an accessible name only when
  Lu is the subject.
- Keep Lu out of dense product UI: tables, forms, toolbars, dialogs that ask for a decision, and
  error messages that need action.

Use the optional `@santi020k/lumen/lu` player and the artwork exported under `lu/` so every
surface shares one source. See the [integration guide](https://lumen.santi020k.com/docs/lu). For
marketing, slides, and print, use the 1280 × 1408 transparent idle master in
[`apps/docs/public/brand/`](../apps/docs/public/brand/README.md). It is AI-generated and carries
C2PA provenance, so share it unchanged.

### Type and rhythm

Text uses eleven roles, largest first: `display`, `headline`, `title`, `title-sm`, `lead`, `body`,
`body-md`, `body-sm`, `label`, `caption`, and `micro`. The four title roles carry the theme's
heading face, weight, and tracking; the rest use the interface font. Give a page one `display` or
`headline` and let the steps below it carry the hierarchy. Skipping roles reads as noise, and
inventing sizes between them breaks the rhythm. In product code, use `Typography variant` or the
`--ui-text-<role>` variables rather than literal font sizes.

Spacing follows the same principle. Use `related` inside a group, `group` between groups,
`section` between sections, and `page` between page bands such as a hero and what follows it.
`page` grows with the viewport, so a landing page breathes on a wide screen without wasting a
phone's height.

## Interface Principles

- Establish a clear focal point: a page title, featured content, or the current task.
- Use scale, alignment, weight, and spacing to distinguish primary content from supporting detail.
- Keep summary metrics in an open strip; use contained cards for genuinely independent objects.
  Avoid wrapping every section and every nested group in another bordered card.
- Pair generous content regions with compact controls. Density follows the task, while touch
  targets, enlarged text, and keyboard focus remain usable.
- Keep one dominant action per task group. Supporting and destructive actions can be quiet without
  becoming ambiguous; their labels must explain the consequence.
- Use the public primitives and semantic tokens. Visual customization must preserve accessible
  names, reading order, focus visibility, and predictable keyboard interaction.

### Flagship directions

These are curated uses of existing themes, not additional theme names or new component APIs.
The default Lumen identity stays precise, tactile, and editorial across all three directions.

| Direction  | Starting theme           | Composition                                                                           | Interaction                                        |
| ---------- | ------------------------ | ------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Product    | Voltage, Studio or Lumen | Compact controls, open metric strips, grouped rows, one focal work area               | Immediate feedback, quiet secondary actions        |
| Editorial  | Paper                    | Confident headings, generous reading rhythm, image-led features, unboxed lists        | Subtle disclosures and purposeful navigation       |
| Expressive | Signal or Aura           | Selective color and shape emphasis, bold focal content, restrained supporting regions | Tactile press feedback and short state transitions |

Choose a direction for the whole screen before styling individual components. Compare the same
content at phone and desktop widths in both schemes; a theme must not change information order or
application state. Use the workspace, commerce, and editorial templates as composition references.

### Materials by purpose

| Material             | Use                                                                            | Avoid                                                  |
| -------------------- | ------------------------------------------------------------------------------ | ------------------------------------------------------ |
| Canvas / open layout | Reading flow, metric summaries, adjacent sections                              | An enclosing card around every section                 |
| Tonal surface        | Supporting groups; `Card variant="muted"`                                      | Treating a quiet group as a raised interactive object  |
| Contained surface    | Independent content; default Card                                              | Repeated borders on nested children                    |
| Interactive surface  | A genuinely interactive card with an accessible action                         | Hover elevation suggesting an action on static content |
| Translucent surface  | Selected floating navigation and transient controls with the public glass prop | Dense forms, long reading, or nested glass layers      |

Keep content behind translucent controls readable, use opaque fallbacks where needed, and leave
focus rings unclipped. Glass is an optional material, not the default v6 identity.

Button tone uses semantic colors independently of prominence. Custom web themes may set
`--ui-button-success-foreground` to HSL channels for the foreground on a filled success action;
otherwise it follows `on-danger`. Check the actual success foreground/background pair in both
schemes, including nested themes, rather than assuming a brand foreground fits a status fill.

## Motion

Motion should explain a state change, establish hierarchy, or make an entrance feel intentional.
It should never compete with the content.

- Use `--ui-duration-fast` for compact feedback, `--ui-duration` for ordinary state changes, and
  `--ui-duration-slow` for entrances and overlays.
- Reserve `--ui-duration-entrance` (700ms) for editorial reveals and split text, and
  `--ui-duration-scene` (1000ms) for curtains and page-level transitions. Never use them for
  controls or feedback.
- Use `--ui-ease` for interaction and `--ui-ease-emphasized` for entrances. Use
  `--ui-ease-in-out` for movement between two resting states, such as a lifting panel, and
  `--ui-ease-accelerate` for exits that leave the screen.
- Move things on springs. Transitions of position, scale or size use `--ui-spring-<name>` with its
  matching `--ui-spring-<name>-duration`. Use `fast` for press feedback, menus and popovers,
  `standard` for dialogs, toasts and lifting cards, and `slow` for sheets and drawers. Use
  `bouncy` only for a small indicator that should feel physical, such as the switch thumb. Color
  and opacity keep the cubic Bézier easings. Native adapters use the same physical springs.
- Read the role variables, not a named spring: `--ui-spring-move` for movement and
  `--ui-spring-press` with `--ui-press-scale` for press feedback. Motion intensity
  (`data-ui-motion="calm|standard|expressive"`) retunes them together, so a product chooses its
  character in one place. Use calm for dense tools and expressive for playful or marketing
  surfaces; never mix intensities within one view.
- Shared-element transitions (`transitionName`) carry one object between two views, such as a
  card that opens into its page. Name the object, not its container, and keep one per navigation.
- Prefer `ScrollReveal` for one content block and `RevealGroup` for a short staggered sequence.
- Keep stagger intervals short and ordered. Do not stagger long reading surfaces.
- Use `AnimatedNumber` only when the change in value is meaningful.
- Do not use marquees, endlessly moving text, or decorative motion on every card.
- Keep scroll-linked motion (`Parallax`, `ViewProgress`) to a few editorial moments, such as a
  framed cover or a section edge. Offsets stay small, and text never moves out of reading order.
- Every animation must preserve readable server-rendered content and honor
  `prefers-reduced-motion`.

### Interaction roles

| Role         | Treatment                                                                         | Reduced motion                                         |
| ------------ | --------------------------------------------------------------------------------- | ------------------------------------------------------ |
| Press        | Brief tactile feedback only on enabled controls                                   | Color/state feedback without movement                  |
| Selection    | A clearly filled or outlined active item; do not rely on animation to identify it | Active state changes immediately                       |
| Disclosure   | Short open/close feedback without moving unrelated content                        | Immediate visibility change                            |
| Overlay      | Establish the foreground layer and retain focus/dismissal behavior                | Immediate presentation with the same focus behavior    |
| Async action | Reserve label/spinner space, prevent duplicate submission, announce the outcome   | Static progress text and the same outcome announcement |

Use the existing durations, easings and springs. Do not animate all properties, and keep springs
on spatial movement rather than adding motion to every control.
The application owns request cancellation, retries, success messages, and persistence; styling
must not imply that an operation has completed.

## Naming

- Product name: `Lumen UI`.
- Package scope: `@santi020k/`.
- Package names: `@santi020k/lumen`, `@santi020k/lumen-core`, `@santi020k/lumen-astro`,
  `@santi020k/lumen-react`, and `@santi020k/lumen-elements`.
