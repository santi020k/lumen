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

Web templates include `blank`, `analytics-dashboard`, `saas-admin`, and `auth-onboarding`. React
also offers six application starters, described below. Native starters use `blank` or `settings`.
Theme choices are `default`, `glass`, `paper`, and `santi020k`, with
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

## React application starters

```bash
lumen create --framework react --template finance --cwd ./my-finance-app --dry-run
```

These templates require `--framework react`; every other framework is rejected with
`Choose React for the application starters.` Each one writes `src/lumen/<template>.tsx`, which
exports `StarterApp`, and a shared `src/application.css`. The package adds `@santi020k/lumen-core`
beside `@santi020k/lumen-react`.

- `saas`: sign-in and workspace flow. It never asks for or stores a password.
- `finance`: transactions entered with `AmountField`, kept in integer cents, with formula-safe CSV
  export.
- `productivity`: a command center with keyboard shortcuts, a task board and a schedule.
- `commerce`: checkout ending in an order confirmation. It collects no card details.
- `ai`: threads, streamed replies, tool approvals and file previews, with stop and failure states.
- `desktop`: a notebook with a note list, editor and inspector in resizable panes, plus a Tauri 2
  shell.

### Local demo limitations

The data comes from in-memory fixtures. Nothing calls a network service: sign-in, checkout,
streamed replies, tools and uploads are simulated and reset on reload. The SaaS, commerce and
finance starters offer a **Reset demo** action. Only `desktop` keeps data, in the webview's
`localStorage`, and it falls back to its examples when that storage is unavailable or invalid.
Connect your own services, authorization, and storage before collecting personal information or
processing payments.

### Desktop setup

The `desktop` template adds `src-tauri/` with `Cargo.toml`, `build.rs`, `icons.mjs`,
`tauri.conf.json` and `src/main.rs`. Tauri loads the built Vite output from `../dist`; no development
URL is configured and the Tauri CLI isn't added to `package.json`.

Tauri needs `src-tauri/icons/icon.png` to compile on macOS and Linux and `src-tauri/icons/icon.ico` on
Windows. The desktop `build` script runs `node src-tauri/icons.mjs` first, which writes any of these
placeholder icons that are missing. It doesn't replace icons you add yourself. The generated
`.gitignore` also excludes `src-tauri/target/` and the schemas Tauri writes to `src-tauri/gen/schemas/`.

1. Install the [Tauri 2 prerequisites](https://v2.tauri.app/start/prerequisites/) and a Rust
   toolchain that supports the 2024 edition.
2. Run `pnpm install` and `pnpm run build`. The build writes the placeholder icons before the web app.
3. Run `cargo run --manifest-path src-tauri/Cargo.toml`. Rebuild the web app after changes.
4. Replace `com.example.lumen.notebook` with your own identifier before distribution.

If another window saves first, the notebook checks the stored copy before writing. When it
detects a change, it keeps your edits in the editor. Copy them before reloading the newer
notes. This local example has no locking or automatic merge for simultaneous writes.

Before distributing the app, replace the sample artwork, enable bundling and configure signing. `pnpm run dev` still runs the same screens in a browser.

## Native settings starters

```bash
lumen create --framework react-native --template settings --cwd ./my-settings-app --dry-run
```

`settings` is available only for React Native, SwiftUI and Compose; web frameworks are rejected.
All three open with the same local profile and accept the same edits. They have Profile,
Notifications and Privacy sections behind adaptive navigation, validated display name, email and
bio fields, and a save with visible pending, saved, unsaved and failure states. A
**simulate offline** preference shows the failure path and keeps the edits.

- React Native: `App.tsx` and `src/settings/` with the profile model, form and screens, inside the
  Expo project.
- SwiftUI: `StarterView`, `SettingsRootView`, `ProfileFormView`, `SettingsScreens` and `Profile` in
  `Sources/LumenStarter/`. Render `StarterView()` from the host app.
- Compose: `LumenStarter.kt`, `ProfileForm.kt`, `SettingsScreens.kt`, `SettingsModel.kt` and the
  dependency snippet, for an existing Compose app.

Use sample data. The save delay makes the pending state visible. React Native keeps changes in
memory until restart. SwiftUI uses `UserDefaults` and Compose uses `SharedPreferences` for saved
profiles and preferences, including the simulated offline setting. Turn it off before retrying.

When the system restores a SwiftUI scene, `SceneStorage` can bring back a draft if its
original profile still matches the saved one. The two profiles together must fit within
4,000 UTF-16 code units. Saving or discarding clears the draft. An interrupted save needs
an explicit retry. Scene restoration depends on the system, so save important edits before
closing a window.

For Compose, copy all four Kotlin files into the same package and include both dependencies from
the snippet. The adaptive navigation needs `lumen-compose-icons`.

When Android restores the activity, Compose restores unsaved edits if the saved profile still
matches the original and the two profiles together fit within 4,000 UTF-16 code units. This bound
keeps the saved state small. A newer saved profile takes precedence. If rotation interrupts a save,
review the restored fields and press **Save profile** again. Drafts stay out of `SharedPreferences`.

No starter connects to an account, notification or analytics service. Connect those in the host
app and check keyboard access, safe areas and screen readers on target devices.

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
the trigger above 64 rem. The panel centers when none of the anchored positions fit.
Browsers without CSS anchor positioning keep the centered desktop layout.
The panel stays modal in every layout.

Supply meaningful labels and a real fallback route. Astro and React accept `id`, `title`,
`triggerLabel`, `closeLabel`, and `fallbackHref`; place your fields in the slot or children.
Elements installs editable markup and registrations. Keep IDs unique for every instance.
The recipe retains native dialog modality at every width; it does not change a menu into a modal
or invent drag gestures. Elements keeps a native `dialog` child for full modality, and `layout`
styles that child. Test nested controls, long content, keyboard overlap, and focus in your
application. Existing React Native adaptive sheets remain unchanged.
