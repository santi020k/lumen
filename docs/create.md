# Lumen Create

Use [Lumen Create](https://lumen.santi020k.com/create) to choose a framework, theme, scheme, and
editable starter. The page shares a bounded configuration URL and a local CLI command. Native
previews show shared web colors; they are not a substitute for a native build or device checks.

## Preview and create

```bash
lumen create --framework astro --theme paper --template analytics-dashboard --cwd ./my-app --dry-run
lumen create --framework astro --theme paper --template analytics-dashboard --cwd ./my-app
lumen create --config ./lumen-create.json --cwd ./my-app --dry-run
```

`--dry-run` lists the files without creating directories or modifying files. Creation uses the
existing registry installer's path and link protections, checks every destination before writing,
and refuses existing files. It never installs packages, runs scripts, chooses application
identifiers, signs builds, or publishes a project. Keep the reviewed directory exclusive to the
creation process; this is not a transactional installer for concurrent writers.

The downloaded `lumen-create.json` uses `schemaVersion: 1`. Explicit CLI options override its
choices. Unknown choices, unsupported native combinations, non-finite hues, and configurations
larger than 32 KiB are rejected. `lumen init` retains its existing setup-printing behavior.

## Output by framework

| Framework      | Output                                                                             | First validation                                                                |
| -------------- | ---------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Astro          | Astro app with runtime, theme CSS, and optional bundled product recipe             | `pnpm install`, `pnpm run build`                                                |
| React          | Vite app with React root, theme CSS, and optional bundled product recipe           | `pnpm install`, `pnpm run build`                                                |
| Web Components | Vite app with registered Elements, theme CSS, and optional bundled product recipe  | `pnpm install`, `pnpm run build`                                                |
| React Native   | Expo app with LumenProvider, SVG dependency, safe areas, and an interactive screen | `pnpm install`, `pnpm exec expo install --check`, `pnpm run typecheck`          |
| SwiftUI        | Swift package containing an editable StarterView                                   | `swift build`; add the package to the existing Xcode app                        |
| Compose        | Editable screen and dependency snippet for an existing Android app                 | Integrate the screen, run `lumen doctor-native`, then `./gradlew assembleDebug` |

Web templates include `blank`, `analytics-dashboard`, `saas-admin`, and `auth-onboarding`. Native
starters use `blank`. Theme choices are `default`, `glass`, `paper`, and `santi020k`, with
explicit `light` or `dark` appearance. Web also supports `custom` with `--hue` and `--accent-hue`
between 0 and 360. Create doesn't offer the Luminous, Voltage, Signal, Classic, Studio or Aura
product themes. The generated web projects load the full stylesheet, so set `data-lumen-preset` on the root
to use one. In a native starter, use the [named theme APIs](appearance-presets.md#named-themes-on-mobile).
For brand colors, add a generated [palette](appearance-presets.md#custom-palettes) to the starter.

The starter pins each Lumen adapter from the bundled release manifest rather than assigning the
umbrella version to every adapter. The Expo toolchain follows the repository's tested Expo catalog.
Create does not verify current registry publication. A release candidate may reference packages
that are not published yet; use a published CLI release when creating an external consumer.

The generated web projects use the full stylesheet as an explicit convenience. Follow
[selective installation](selective-installation.md) when measuring and optimizing delivery.
Preserve the host's navigation, authentication, persistence, and deployment responsibilities.

## Theme studio handoff

The theme studio's **Start with these base colors** action transfers the selected preset or
generated brand/accent hues. Manual hex colors, imported CSS, and radius, spacing, or border edits
remain in the CSS export; the action does not claim to transfer an exact edited theme. Use the
[portable theme pack](https://lumen.santi020k.com/docs/theme-packs) workflow for versioned complete
light/dark palettes and native exports.

## Adaptive overlay recipe

```bash
lumen add adaptive-overlay --target astro
lumen add adaptive-overlay --target react
lumen add adaptive-overlay --target elements
```

The recipe composes the public Dialog and its parts with `layout="responsive"`. A single content
tree becomes a bottom sheet at 40 rem and narrower and remains a centered dialog above it. CSS
changes presentation without remounting fields, preserving their draft, selection, focus, and
scroll position. Modal semantics, Escape, outside dismissal, and trigger focus restoration remain
owned by the existing Dialog controller. Pass `anchored` in Astro or React, or add the
`adaptive-overlay--anchored` class to the native dialog in Elements, to position the panel beside
the trigger above 64 rem. Browsers without CSS anchor positioning keep the centered layout.
The panel stays modal in every layout.

Supply meaningful labels and a real fallback route. Astro and React accept `id`, `title`,
`triggerLabel`, `closeLabel`, and `fallbackHref`; place your fields in the slot or children.
Elements installs editable markup and registrations. Keep IDs unique for every instance.
The recipe retains native dialog modality at every width; it does not change a menu into a modal
or invent drag gestures. Elements keeps a native `dialog` child for full modality, and `layout`
styles that child. Test nested controls, long content, keyboard overlap, and focus in your
application. Existing React Native adaptive sheets remain unchanged.
