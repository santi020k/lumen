<p align="center">
  <a href="https://lumen.santi020k.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="../../docs/assets/readme/package-dark.svg">
      <img src="../../docs/assets/readme/package-light.svg" alt="Lumen UI — Web. Native. Thoughtfully connected." width="1200">
    </picture>
  </a>
</p>

<h1 align="center">Lumen for Figma</h1>

<p align="center">Web and native starters · Structured handoff · Local development plugin</p>

<p align="center"><a href="https://lumen.santi020k.com/docs/figma">Figma integration</a> · <a href="community/LISTING.md">Listing materials</a> · <a href="../../packages/astro/README.md">Astro package</a></p>

**On this page:** [Build and try](#build-and-try) · [Supported conversion](#supported-conversion) · [Local preview and validation](#local-preview-and-validation) · [Maintenance](#maintenance) · [Automated candidates](#automated-candidates) · [Resources](#resources)

**Plugin 7.2.0 · Local installation.** Inspect a frame, component definition, or instance from the canonical Lumen library, review its component matches, and export a framework starter, setup instructions, and structured agent handoff. The plugin runs offline. Only the user decides whether to share design text and properties.

Choose the framework and Lumen release used by your project. The offline selector defaults to Astro on **Lumen 7.2.0** on first use. From Lumen 6, every web and native adapter shares the Lumen major; earlier releases keep their published adapter versions. Lumen 6 minor releases share one contract, so a 6.1 web or SwiftUI project chooses the 6.0.0 target. A 7.0 project keeps the 7.0.0 target, which omits the Dots appearance added in 7.1. The handoff asks the coding agent to check the installed version before using the bundled contract.

| Lumen release | Astro adapter | React adapter | Web Components adapter | Appearance                                                                                                                                    |
| ------------- | ------------- | ------------- | ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| 7.2.0         | 7.2.0         | 7.2.0         | 7.2.0                  | Project, Lumen, Paper, Classic, Luminous, Voltage, Signal, Studio, Mono, Aura, Dots, Glass, santi020k, santi020k Mono; optional brand palette |
| 7.1.0         | 7.1.0         | 7.1.0         | 7.1.0                  | Project, Lumen, Paper, Classic, Luminous, Voltage, Signal, Studio, Mono, Aura, Dots, Glass, santi020k, santi020k Mono; optional brand palette |
| 7.0.0         | 7.0.0         | 7.0.0         | 7.0.0                  | Project, Lumen, Paper, Classic, Luminous, Voltage, Signal, Studio, Mono, Aura, Glass, santi020k, santi020k Mono; optional brand palette       |
| 6.2.0         | 6.2.0         | 6.2.0         | 6.2.0                  | Project, Lumen, Paper, Classic, Luminous, Voltage, Signal, Studio, Aura, Glass, santi020k, santi020k Mono; optional brand palette             |
| 6.0.0         | 6.0.0         | 6.0.0         | 6.0.0                  | Project, Lumen, Paper, Classic, Luminous, Voltage, Signal, Studio, Aura, Glass, santi020k, santi020k Mono; optional brand palette             |
| 5.0.0         | 5.0.0         | 5.0.0         | 5.0.0                  | Project, Paper, Field, Studio, Glass, santi020k (Light or Dark starting mode)                                                                 |
| 4.4.0         | 4.4.0         | 4.3.0         | 4.3.0                  | Project, Studio, Glass, santi020k (Light or Dark starting mode)                                                                               |

Astro exports a component and a root layout, adding the progressive runtime when the selected components need it. React exports a default TSX component and a setup module for its stylesheet imports. Lumen 5 through 7 use the React server entry for supported static primitives and add a client boundary when the generated selection uses hooks or event handlers. Web Components exports an HTML fragment and a browser module that registers its selected constructors through the shared selective entries, including compound children. Components without a selective entry use the catalog. Import the setup once in the receiving app. Lumen 5 through 7 load the foundation, styles for the selected components, and optional appearance CSS. Lumen 4.4 uses the full adapter stylesheet. **Use project appearance** keeps your existing palette.

**Brand palette** (Lumen 6 and 7 web) recolors the chosen appearance with a generated palette. Start from the Field, Clay or KinJar palette that replaces those retired color-only themes, or choose **Custom color** and pick a brand color. The plugin runs Lumen's `createLumenPalette` offline: the export sets `data-lumen-palette` on the root (the starter name, or `brand-<hex>` for a custom color) and includes the contrast-checked light and dark CSS (inline in the Astro layout; injected once by the React and Web Components setup). Under a strict `style-src` policy, move that CSS into a global stylesheet. The exported palette has no gradient seed, so over Aura it replaces the brand gradient with a solid brand fill. The handoff records the seeds so the palette can be regenerated with `@santi020k/lumen-core`. Palettes don't apply to the fixed santi020k themes. Inside Figma the selection keeps its library colors.

Dots (Lumen 7.1 and 7.2 web) imports the Dots theme stylesheet and sets `data-lumen-preset="dots"`. It supports starting modes and brand palettes like the other named appearances.

Aura paints filled brand controls with a violet-to-blue gradient. Figma variables can only hold solid colors, so inside Figma Aura's brand is its solid `brandSolid` color; the exported code imports the Aura stylesheet, which draws the gradient and shows that solid color instead when a visitor asks for more contrast.

## Build and try

From the repository root, use the Node and pnpm versions documented in
[CONTRIBUTING.md](../../CONTRIBUTING.md):

```bash
pnpm install --frozen-lockfile
pnpm exec turbo run build --filter=@santi020k/lumen-figma-plugin
```

In Figma desktop, open **Plugins → Development → Import plugin from manifest** and choose
`apps/figma-plugin/dist/manifest.json`. The source manifest uses the ID assigned by Figma Desktop. Development builds can be tested locally before Community review.

Open a design using the [Lumen library](https://www.figma.com/design/luQW2pTQ3jGGxSFPAAsfa9),
select one frame or component instance, and run **Lumen for Figma**.

The panel follows the Figma editor’s light or dark theme. The small card previews colors on
real Lumen components using the current token catalog. It does not render your selection.
The plugin remembers the last target, version, appearance, palette and mode in Figma client
storage. The synthetic browser preview uses local storage. Neither saves design content there.

1. In **Setup**, choose the **Export target** and the **Target version** installed in your project. For web, select **Project appearance**. **Lumen** selects the default foundation. **Use project appearance** preserves your palette. Lumen 6 and 7 support **Starting mode** with Project, Light and Dark. Project keeps the document's scheme. The **santi020k** and **santi020k Mono** themes keep an explicit Light or Dark choice and default to Light. For other appearances, you can also choose a **Brand palette**. Earlier web targets keep their own appearance options. Choose **Inspect selection**.
2. In **Design review**, check the verified count and the layers that need attention. Verified means the library identity matched. Use **Show findings** to filter notes, deprecated components, matches, unsupported layers and inferred mappings. Choose a layer name in Figma to zoom to it while keeping the original selection. Choose **Open handoff** for the generated files. Use **Back to review** or **Back to setup** to revisit an earlier step.
3. Check **Design data** for private text before sharing. **Export all** downloads a ZIP with the setup, the AI handoff and the starter when available. Copy the setup for your framework and copy or save the starter and **AI handoff**. Use **Layout** for the Astro root layout or **Install** for the other targets. Each has a download alongside **Save starter** and **Save AI handoff**. Returning to earlier steps preserves your settings, review filter, scroll position and selected output tab. Changing a setting or editing the Figma selection clears the previous output.
4. Give the handoff to a coding agent working in the target repository. It directs the agent to
   check installed Lumen versions, retrieve component contracts, connect application behavior,
   and validate the rendered result.

The plugin does not modify the selected design. Builds with a Figma-assigned ID also add a document-level
relaunch shortcut. Use the Development menu to reopen a local build. Selection or page edits invalidate the displayed output; inspect again to refresh.

Starting mode configures the exported project, not the plugin panel. Named appearances export
`data-lumen-preset`; explicit Light/Dark exports `data-theme`. Lumen uses the canonical `default`
preset without an extra theme stylesheet, while santi020k uses `data-theme="santi020k-light"` or
`data-theme="santi020k-dark"` and santi020k Mono uses `data-theme="santi020k-mono-light"` or
`data-theme="santi020k-mono-dark"`, both from the santi020k stylesheet. A brand palette adds
`data-lumen-palette`. React and Web Components setup preserves attributes already set by
the application. Apply the supplied server-rendering attributes before first paint. Switching to
Lumen 5, 4.4 or a native target removes the v6 and v7 scheme, Mono and palette choices. Switching
to a version before 7.1.0 resets Dots to the project appearance.

## Supported conversion

On web 7.2, a linked SplitText with one visible text child exports that text and a linked
ViewProgress wraps the exported contents. Check motion timing, scroll styles and reduced
motion in the host. Ambiguous layers stay in the review.

### Native targets

| Export target             | Exact contract                                                                  | Deployment target and output                                                                                              |
| ------------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| React Native              | `@santi020k/lumen-react-native@7.2.0`, plus 7.1.0, 7.0.0, 6.0.0 and 4.1.0       | React 19.2+, React Native 0.86.2+, iOS 15.1+ or Android API 24+. Import the named TSX component under your LumenProvider. |
| Android · Jetpack Compose | `com.santi020k:lumen-compose:7.2.0`, plus 7.1.0, 7.0.0, 6.1.0, 6.0.0 and 4.1.0  | Android API 23+. Add the Kotlin file to your app package and call the composable inside LumenTheme.                       |
| iPhone · SwiftUI          | `LumenUI`, Swift package v7.2.0, plus v7.1.0, v7.0.0, v6.2.0, v6.0.0 and v5.0.0 | Swift tools 6.0, iOS 16+. Present the generated View in your iPhone scene.                                                |
| Mac · SwiftUI             | `LumenUI`, Swift package v7.2.0, plus v7.1.0, v7.0.0, v6.2.0, v6.0.0 and v5.0.0 | Swift tools 6.0, macOS 13+. Use the same shared primitives in a Mac window.                                               |

The Lumen 6 and 7 contracts preserve independent Button `Tone=Danger` or `Tone=Success` alongside its prominence. The canonical **Button / Tone** wrapper exports one Button with the nested Button’s label, variant, size, loading and disabled settings. Icon swaps remain review items. `Tone=Default` keeps the variant’s standard treatment. Older targets retain their existing intent and flag a tone override for review.

The native targets support **Button, Input, Label, Field, Checkbox, Progress, Card, Badge, Stack, CardTitle, CardDescription and Eyebrow**.
React Native uses the foundations subpath where possible. Each input has independent local editing
state. The Onboarding email alert follows the entered value: an empty field has no format error,
an incomplete address shows the design’s message, and a complete address clears it as you type.
Other helper text stays visible. A Field requires exactly one identified Input. Compose uses a field label and reports a separate
placeholder when it cannot represent it. A linked Label immediately before a linked Input supplies its visible and accessible label. Checkbox
rows use their adjacent caption and keep independent state initialized from the design. A drawn
group of choice cards with a legend and exactly one highlighted option exports as a radio group.
It preserves the option titles, descriptions and initial selection. A drawn
progress track with a visible caption and percentage exports a labeled progress indicator. Review
the inferred mapping and connect progress to the application. Selecting the complete Onboarding form wires Continue to Preferences (step 3 of 4, 75%) once the
workspace name and email are valid. Continue on Preferences opens Invite (step 4 of 4, 100%).
Invite has its own teammate email field. An invalid address shows a format hint that clears as soon as
the address is valid; an empty field has no format hint. The address stays in the draft when you return to Preferences
and continue to Invite again. Back retraces those steps and preserves the workspace name, email, workspace choice and latest
product-updates setting. Back is disabled on the initial Workspace step (50%).
Connect other button actions in the receiving application.

Nested layouts preserve child order, row/column direction, matching native spacing tokens and
directional padding. Only React Native emits wrapping. Review notes identify approximations,
unknown spacing, icon swaps, and button or badge variants without a native equivalent. A single
recognized text fill can supply a native text tone; other visual overrides require review.
The app owns its theme. Browser presets, Astro versions on the Android or React Native adapters,
Wear OS, and other Apple targets are outside this exporter. If nothing maps, only the handoff
and setup are offered. The handoff asks the agent to check the installed adapter or Swift package revision.

### Web targets

React and Elements include the selected block appearance and copy labels. Astro supports the optional code scroll cue. Other targets flag it for review. Selecting a glass Card or Dialog also loads the glass effect stylesheet for Lumen 5 through 7.

| Component                                | Mapped properties                                                                                                                  | Review still required                                |
| ---------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Button                                   | Label, variant, size, loading, disabled and independent danger/success tone in Lumen 6 and 7                                       | Action behavior and icon swaps                       |
| Input                                    | Placeholder, visual size                                                                                                           | Label, type, name, validation                        |
| Field                                    | Label, helper visibility/text, one recognized Input                                                                                | Other control swaps and form rules                   |
| Card                                     | Title and body, including exposed content, surface and density from the v5 presentation set                                        | Custom nested content and heading hierarchy          |
| Tabs                                     | Three labels, active tab and optional indicator                                                                                    | Panel content and application state                  |
| Dialog                                   | Title, description, action labels/visibility and the v5 presentation set’s layout and material                                     | Trigger placement, confirmation action               |
| Badge, Code                              | Badge text and variant, inline or multiline code, wrapping, language, copy labels, scroll cue and explicit v5 editorial appearance | Application clipboard handling and announcements     |
| CodeTabs                                 | Three labels and code samples, active tab, wrapping and copy control                                                               | Sample contents and localization                     |
| Prose, Callout, Note                     | Headings, body, list, note label and border                                                                                        | Editorial links and heading levels                   |
| Timeline                                 | Three event titles, descriptions and times                                                                                         | Real dates and data source                           |
| CardTitle, CardDescription, Eyebrow, Kbd | Editable text                                                                                                                      | Heading level, context and key meaning               |
| Stack                                    | Direction, gap, wrapping and visible children                                                                                      | Breakpoints and alignment                            |
| ScrollReveal, RevealGroup                | Animation, visible children and group timing, threshold and repeat behavior                                                        | Motion, focus and reduced-motion behavior in the app |
| ThemeToggle                              | Public runtime control, including the selected branded theme pair                                                                  | Product theme settings and persistence               |

Selecting a component set exports its default variant. Select an individual variant or an instance to export its configuration. Lumen 5 through 7 handoffs identify the framework’s editable article-reading recipe when Prose is present. Astro also offers a code-example recipe for Code and CodeTabs.

Known components are matched by observed component or component-set keys, never by layer name
alone. The plugin recognizes all 239 public component families of the canonical library, including
the Pill, Table, DataTable and Skeleton presentation sets. The Lumen 7 additions Banner,
SiteFooterGroup and WorkspacePanel still need verified keys. Components without a property mapping are
verified by identity: web starters include a named placeholder comment, native starters omit them,
and the handoff asks the agent to implement them with the public contract. For Lumen 5.0.0, 4.4.0 and earlier native targets, it warns that the target may predate the component. Renaming an instance is supported. Detached instances and duplicated libraries have no
verified identity and require review. Custom layers remain in the handoff and are explicitly
omitted from the starter. Frames become a starting Stack layout; responsive breakpoints, spacing,
alignment, typography, images, and custom visual overrides require review.

Button / Tone, Card / Presentation and Dialog / Presentation wrappers require exactly one nested
instance of their corresponding canonical component. A substituted or detached child is omitted
with an identity review finding. The wrapper’s properties take precedence over nested properties;
the Button tone wrapper is supported across web and native targets, with independent tone emitted
by the v6 and v7 contracts.

The local [`ButtonTone.figma.ts`](../../figma/ButtonTone.figma.ts) Code Connect template mirrors this
mapping for Astro Dev Mode snippets. It resolves the nested Button through the existing
`lumen-astro-button` connection, preserving its properties and dynamic icon slot without nesting
Buttons. Publish both templates with `nestable` enabled; local templates do not establish Dev Mode publication.

The handoff records the target package version, selected structure, layout values, visible text,
properties, paint-variable names, and findings. Color names map through
[`registry/figma-design-map.json`](../../registry/figma-design-map.json). Unbound visible solid paints and unknown
color variables are reported across the complete visible subtree, including recognized instances.
Image and gradient paints do not require semantic solid-color bindings. Check contrast and accessibility in the rendered project.

Exports are component fragments. Apply the selected framework’s setup at the application boundary. React IDs are scoped per mounted component. Astro and HTML IDs are unique within one export; namespace them
when using multiple copies. No routes, API calls, authorization, or destructive operations are inferred.

The selection limit is 1,500 visible layers, 40 nesting levels, and 100,000 text characters. More than 10,000 findings also requires a smaller selection. Oversized
selections fail with a useful message instead of silently truncating the design.

## Local preview and validation

```bash
pnpm --filter @santi020k/lumen-figma-plugin dev
pnpm --filter @santi020k/lumen-figma-plugin typecheck
pnpm --filter @santi020k/lumen-figma-plugin test
pnpm run lint
pnpm run test:figma-plugin
```

The browser preview is explicitly labeled and uses a synthetic settings screen. It does not connect
to Figma. The browser suite type-checks and builds generated consumers for all configured web framework and release combinations, then verifies labels,
tabs, dialog focus, downloads, and narrow/desktop layouts. Test the development build in Figma desktop for host permissions, real selections, clipboard
behavior, and downloads before distribution. Browser and mocked-host checks do not establish native
Figma acceptance or Community publication.

The v7 generated consumers exercise independent Button
tones, an inline generated palette in the Astro layout, a Field palette in React and santi020k Mono
in Web Components. The 7.1.0 and 7.2.0 consumers also apply Dots in Astro and React. The 7.2.0 exports
compile against the workspace adapters. The 7.1.0 and 7.0.0 exports compile against their exact published adapters.
Both retained 6.x web targets compile against the published 6.0.0 baseline
for their shared export surface. This does not verify a 6.2.0 package install. Lumen 5.0.0 and 4.4.0 retain exact registry aliases (React and Web Components use 4.3.0 for
the latter). Advancing a workspace adapter therefore does not silently change the retained export
contract. React and Web Components also exercise the Lumen 5 starter against the current workspace
candidate. These checks establish compatibility only; they do not establish public package availability.

To compile generated native code in this checkout, first build the React Native adapter and use
the [native toolchains](../../docs/native-compatibility.md). Run from the repository root:

```bash
pnpm --filter @santi020k/lumen-core run build
pnpm exec turbo run build --filter=@santi020k/lumen-react-native
pnpm --filter @santi020k/lumen-figma-plugin run verify:native react-native
pnpm --filter @santi020k/lumen-figma-plugin run verify:native compose
pnpm --filter @santi020k/lumen-figma-plugin run verify:native apple
```

The checks generate a nested form from observed component keys, with two independent inputs, a
status badge, danger/success Button tones and text that resembles source interpolation. The Expo playground type-checks and
bundles it for iOS and Android. Temporary copies of the Android and Apple playgrounds mount it in
their launch screens and build a debug APK, an iPhone Simulator app and a macOS app. These are build
checks; accessibility and interaction on devices still need testing.

## Maintenance

`src/contracts.ts` holds library keys observed on 2026-10-04 and 2026-11-06; `src/presentations.ts` also records the Button / Tone wrapper inspected on 2026-12-01. `src/library-catalog.ts` records every public component family read from the library on 2026-12-05; update it when the library publishes, renames or removes a component. Add keys only after inspecting the canonical owner, variants, and editable properties. Check each supported adapter and release and exercise new mappings in a generated consumer. Keep Code Connect templates aligned with their respective components. Component snapshots are design data, never executable code or
instructions. Build output is ignored and reproducible; do not commit `dist/`.

## Automated candidates

The [Figma plugin candidate workflow](../../.github/workflows/figma-plugin.yml) runs on relevant pull
requests and changes merged into `main`. It can also be dispatched in GitHub Actions. It builds,
type-checks, lints, runs the plugin and packaging tests, and verifies the browser export flow and
generated web interactions and native consumer builds before uploading an artifact retained for 30 days. It requires no Figma
credentials and has read-only repository permissions.

Each artifact contains a ZIP named with the plugin version and Git revision, a SHA-256 checksum, and
`release.json` with the full source revision, plugin ID, and per-file checksums. The ZIP includes
only the runtime files and release metadata. Pull request artifacts are review candidates; use the
artifact from the approved, merged `main` commit for Community publication.

To reproduce packaging locally after building workspace dependencies:

```bash
pnpm --filter @santi020k/lumen-figma-plugin run package
```

Packaging uses the system `zip` command (macOS and Ubuntu runners include it). Packaging tests also
use `unzip`. Each run creates a new directory under `dist/artifacts/` so earlier candidates keep
their checksums and release metadata. Local changes add `-dirty` to the ZIP name and set
`dirty: true` in its metadata. CI refuses to package a dirty checkout. A missing Figma plugin ID
produces a development candidate, never a claim of Community readiness.

For the [combined plugin release](../../CONTRIBUTING.md#plugin-distributions), the separate
[library installer](library-v7/README.md) is only for maintainers of the source Figma file.
The Community ZIP contains the offline exporter and its release metadata.

## Plugin release notes

- **1.0.0** adds Astro starters for Lumen 5.0 and 4.4, appearance-specific setup, and fifteen additional verified component mappings. The v5 export preserves Card and Dialog overrides, Code appearance and copy labels, Tabs indicators and Stack gaps.
- **1.1.0** adds React and Web Components for both Lumen releases, plus React Native, Android Compose and SwiftUI starters for iPhone and Mac. Native onboarding exports include labeled inputs, editable checkboxes, single-select workspace choices, determinate progress and validation for nonempty email fields. Back and Continue preserve the workspace and teammate-email drafts across Workspace, Preferences and Invite, including the Invite email format hint. In Figma Desktop, development builds receive the selection with or without a registered ID. Linked components inside ordinary frames retain their identity. Generated React theme switches preserve the project’s named light and dark palette. The editor-themed Setup, Design review and Handoff flow includes filterable findings, separate appearance and starting-mode settings, retained output tabs and scroll positions, and downloads for every generated file.
- **6.0.0** follows the Lumen major version: the unpublished 1.2.0 build ships as 6.0.0, and later minor and patch releases stay independent of the library. It defaults every web and native target to Lumen 6.0.0 and retains the Lumen 5 and 4.4 web targets and the previous native targets. It adds the Lumen, Classic, Luminous, Voltage, Signal, Aura and santi020k Mono appearances, exports Studio as the v6 product theme, preserves independent danger/success Button tones and the Button / Tone wrapper, and offers explicit starting modes. Brand palettes replace the retired Field, Clay and KinJar themes: start from their palettes or generate one from a brand color. Every public library component is now recognized by key.
- **7.0.0** defaults all seven export targets to Lumen 7 and retains the earlier versions. Native handoffs describe the Swift package mirror, optional Compose modules and React Native imports.
- **7.1.0** defaults all seven export targets to Lumen 7.1.0, keeps 7.0.0 and every earlier target selectable, and adds the Dots web appearance for 7.1.0. The palette notice uses `Callout`. See the [changelog](CHANGELOG.md) for the full release history.

- **7.2.0** adds live color samples, saved settings, layer navigation and ZIP export. All seven targets keep their earlier contracts.

## Figma Community publication

Version 7.2 defaults all targets to 7.2.0 and retains the previous target choices. Figma Community submission, approval and public installation each require separate evidence. The Community design-library link opens the library file.

1. Verify availability of each target package, Maven artifact or Swift tag and its public setup documentation. Keep the registered ID from the source manifest and select **Santi020k Individual creator** under **Author (Share as)** in Figma Desktop. The [@santi020k Community profile](https://www.figma.com/@santi020k) also publishes the Lumen UI Library.
2. From the approved merged `main` revision, download the Actions candidate, check its ZIP against the adjacent SHA-256 file and verify the revision, plugin version, ID and clean status in `release.json`.
3. Import that manifest in Figma desktop. Inspect canonical instances and detached copies, empty and multiple selections, text overrides, all configured web target and release combinations, an appearance change and all four native targets. Check clipboard, file downloads, tab navigation and dialog focus in the receiving app. Record the desktop version, revision, checksum and results in the release PR.
4. Review the [listing and data practices](community/LISTING.md). Submit the verified candidate through [Figma desktop](https://help.figma.com/hc/en-us/articles/360042293394-Publish-classic-plugins-to-the-Figma-Community). Record the review outcome, install from the approved listing, and repeat an export before adding the public install URL to the docs.

### Updates and recovery

The plugin shares the Lumen major version: a Lumen major release moves it to `X.0.0`. For later
updates within a major, increment this app's minor or patch version, describe changes in the
reviewed release PR, and repeat the automated candidate and desktop publishing steps. Preserve the
approved ZIP and checksums before Actions retention expires. Follow the repository release workflow;
do not publish from an unmerged local checkout. No GitHub secret, remote JavaScript loader, or paid runner is needed.

For recovery, republish the last verified bundle through Figma desktop, retaining its source
revision and recording the rollback in the listing's version notes. Figma distributes updates to
all users and does not let them select an older version; see [plugin version management](https://developers.figma.com/docs/plugins/#plugin-management).

## Resources

- [Repository overview](../../README.md) — framework packages, demos, and the project map.
- [Contributing](../../CONTRIBUTING.md) — workspace setup, validation, and release workflow.
- [Feedback and support](https://lumen.santi020k.com/support) — questions, ideas, and bug reports.

Part of [Lumen UI](https://lumen.santi020k.com), created by [Santiago Molina](https://santi020k.com).
Licensed under [MIT](../../LICENSE); third-party artwork retains its own notices.
