<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../../docs/assets/readme/package-dark.svg">
      <img src="../../docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen Motion Studio</h1>

<p align="center">Product films · Four appearances · Three export formats</p>

<p align="center"><a href="../../docs/brand-guidelines.md">Brand guide</a> · <a href="src">Composition source</a> · <a href="../../docs/marketing/PUBLISHING_QUEUE.md">Publishing queue</a></p>

**On this page:** [Run locally](#run-locally) · [Build, verify, and render](#build-verify-and-render) · [Source and reuse](#source-and-reuse) · [Motion and responsive composition](#motion-and-responsive-composition) · [Draft social copy](#draft-social-copy) · [Resources](#resources)

A private workspace for reusable Lumen product animations. The first pilot, **One interface,
four appearances**, shows the same sample workspace in Lumen Light, Lumen Dark, Glass, and Studio. Studio is
the studio starter palette on flat surfaces; light/dark are color schemes. It uses public Astro components, existing logo
artwork, and the documentation site's locally shipped Montserrat font.

## Run locally

Use the root workspace's Node and pnpm versions. From the repository root:

```bash
pnpm install --frozen-lockfile
pnpm --filter @santi020k/lumen-motion dev
```

Open `http://127.0.0.1:4341/`. Choose Vertical, Square, or Landscape, select an appearance, or play/pause
the 15-second composition. Playback starts only on request. Reduced-motion preferences disable
playback and retain the still-frame appearance controls. Neither preference nor controls mutate
the documentation site's theme or persistent application data.

## Build, verify, and render

```bash
pnpm --filter @santi020k/lumen-motion build
pnpm --filter @santi020k/lumen-motion typecheck
pnpm --filter @santi020k/lumen-motion lint
pnpm --filter @santi020k/lumen-motion test
pnpm --filter @santi020k/lumen-motion test:browser
pnpm --filter @santi020k/lumen-motion check:composition
pnpm --filter @santi020k/lumen-motion render:portrait
pnpm --filter @santi020k/lumen-motion render:square
pnpm --filter @santi020k/lumen-motion render:landscape
pnpm --filter @santi020k/lumen-motion render:outro
```

`test:browser` starts its own preview of this worktree's build and requires the repository's
Playwright Chromium installation. If port 4341 is occupied, select a free test port with
`LUMEN_MOTION_PORT=4379 pnpm --filter @santi020k/lumen-motion test:browser`.
HyperFrames needs a compatible
local Chrome and FFmpeg; its `doctor` command describes missing dependencies. The render scripts
export at 30 fps to:

- `apps/motion/renders/one-interface-four-appearances-vertical.mp4` — 1080 × 1920.
- `apps/motion/renders/one-interface-four-appearances-square.mp4` — 1080 × 1080.
- `apps/motion/renders/one-interface-four-appearances.mp4` — 1920 × 1080.

All three exports are silent; the on-screen text carries the message. Portrait content leaves room
above and below for social overlays. Platform overlays differ, so review the final upload preview
before publication. The source compositions live at `dist/portrait/index.html` and
`dist/square/index.html` and `dist/landscape/index.html`; run HyperFrames preview on either built directory for its timeline
editor. Keep authored edits in `src/` because the next build replaces `dist/`.

HyperFrames local rendering uses no HeyGen credits or subscription. Optional hosted rendering,
generated assets, audio services, and the coding agent can have their own costs. This workflow
does not call those services. CLI scripts disable HyperFrames telemetry. The pinned CLI is the
newest release that satisfied this repository's dependency-age policy when added; review upstream
release notes before upgrading it.

## Source and reuse

- `src/components/BrandOutro.astro` owns the reusable brand ending and its copy props.
- `src/components/DesktopWorkspace.astro` owns the desktop project overview, project progress,
  and weekly completion chart. Its data is explicitly illustrative.
- `src/components/Workspace.astro` owns the mobile sample interface.
- `src/pages/[format].astro` owns the shared message, four appearances, and canvas dimensions.
- `src/scripts/timeline.ts` registers the paused GSAP timeline with precise seeking for export and
  browser playback. Preview messages validate origin, sender, shape, and finite seek values.
- `src/styles/composition.css` owns composition layout; colors come from Lumen semantic tokens.
- `scripts/prepare-assets.mjs` copies existing artwork/font assets and the installed GSAP/CustomEase runtime.
- `scripts/prepare-compositions.mjs` generates a stylesheet from selectors matching the rendered
  composition. It retains component/token rules and removes browser-clock animation/transition
  declarations so the GSAP timeline owns every export frame. It does not change the library CSS.

Generated assets, static output, screenshots, and MP4s are ignored. No published Lumen package
depends on this workspace. Build output can be served by an ordinary static web server; the
preview and composition assets are self-contained and make no remote asset requests.

## Motion and responsive composition

The opening assembles the headline, laptop, and cards in under one second. Desktop project bars
and the chart complete their reveals before each configured appearance still, including reduced
motion previews. Sample desktop and phone actions expose an unavailable state while keeping their
text at full opacity for film readability. Light, Dark, Glass,
and Studio follow at 0, 2.6, 5, and 8 seconds. Each appearance
gets a short headline reveal and component entrance. The sample layout remains consistent so the
material changes are easy to compare. Glass uses public Card and Stat surfaces, translucent layers,
fine highlights, and moving cyan, teal, and warm light behind the interface. All movement belongs
to the paused GSAP timeline, including the background, so seeking remains deterministic. Inactive
scenes are hidden after fading out so their glass layers do not interfere with exported frames.

At 9.7 seconds, the laptop yields to an iPhone-style mobile layout. Both devices use the current public
Astro `DeviceFrame` (`macbook-pro` and `iphone`) from this workspace. The black MacBook Pro finish,
full front edge, and camera notch come from the library component; no published version is needed.
The frame also supports real viewport scaling for iframes. This composition uses slotted HTML
so the single GSAP timeline controls component entrances and exports deterministically.
The desktop overview and mobile workspace share the sample project story. The phone remains at 390 × 844 CSS pixels
with stacked cards and a full-width action. Hardware silhouettes are illustrative.

Devices fit and center within the space between headline and footer. The reusable brand ending
starts at 11.5 seconds: the canonical monogram settles into place, its warm dot lights up, the
wordmark reveals, and the tagline and URL arrive over soft concentric light. CustomEase uses the
public emphasized easing token. The complete film lasts 15 seconds.

### Reusable brand ending

`src/components/BrandOutro.astro` owns the closing card. Import it into future compositions and
reuse the ending section of `src/scripts/timeline.ts`; `data-outro-start` sets its position on the
master timeline. The optional `tagline` and `website` props customize copy while retaining the
canonical logo. `src/composition.ts` is the shared source for chapter times and video duration.

The three standalone compositions at `/outro/portrait/`, `/outro/square/`, and `/outro/landscape/`
contain the same 3.5-second ending, with identical timing and pixels. Like the full film, they
register a paused HyperFrames timeline; the preview's **Brand ending** button shows a still.
`render:outro` creates `lumen-brand-ending-portrait.mp4`, `lumen-brand-ending-square.mp4`, and
`lumen-brand-ending-landscape.mp4` in `apps/motion/renders/`. Append the matching format to future
social edits, or reuse the source for a sharper export at a different resolution.

Portrait, square, and landscape share the message and components, with format-specific typography
and spacing. Desktop workspaces emphasize a clear overview, three totals, two project rows with
progress, and a cumulative weekly completion chart using the public `Sparkline` component.
The chart reveals on the same paused timeline as the project progress bars. Landscape places the message
beside the MacBook to give the screen more canvas space. The phone keeps its original content and
typography; its hardware chrome, including the home indicator, comes from the public frame.
The browser preview scales the canvas to its container and keeps the selected appearance when
formats change.
Static appearance buttons seek to a fully assembled frame; reduced motion retains those controls.

Future pilots can reuse this structure for component spotlights and release highlights. Use
verified features and the [marketing claim ledger](../../docs/marketing/STRATEGY.md); visual
direction remains in [the brand guide](../../docs/brand-guidelines.md).

## Draft social copy

**Caption:** One interface. Four appearances. The same public Lumen UI components in Light,
Dark, Glass, and Studio, adapting from laptop to an iPhone-style mobile screen. Explore the theme playground: https://lumen.santi020k.com/docs/theme-playground

**Visual description:** A sample project workspace stays in the same layout while its colors and
surface styling change from Lumen Light to Lumen Dark to Glass to Studio. The interface assembles in sequence,
then transitions from a MacBook Pro project overview to an iPhone-style screen containing a real mobile layout. Project counts and chart values are illustrative
sample data. The final line points to lumen.santi020k.com.

This is a draft asset and caption. Publication remains subject to the
[publishing queue](../../docs/marketing/PUBLISHING_QUEUE.md); generating a file grants no posting
or deployment authorization.

## Resources

- [Repository overview](../../README.md) — framework packages, demos, and the project map.
- [Contributing](../../CONTRIBUTING.md) — workspace setup, validation, and release workflow.
- [Feedback and support](https://lumen.santi020k.com/support) — questions, ideas, and bug reports.

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](../../LICENSE); third-party artwork retains its own notices.
