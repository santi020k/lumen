import releaseManifest from '../../../../registry/release-manifest.json' with { type: 'json' }
import { toSlug } from '../lib/routes'

import dioxusExampleData from './dioxus-examples.json' with { type: 'json' }

/** One compiled example from packages/dioxus/docs/components, keyed by component name. */
interface DioxusExample {
  code: string
  group: string
}

export interface DioxusLink {
  description: string
  href: string
  label: string
}

export interface DioxusRenderer {
  /** The crate's own gallery example for this renderer, run from packages/dioxus. */
  exampleCommand?: string
  /** The `features` list for the app's own `dioxus` dependency. */
  features: string
  id: 'desktop' | 'mobile' | 'native' | 'ssr' | 'web'
  label: string
  /** How the app runs with this renderer. */
  runCommands: readonly string[]
  target: string
}

export interface DioxusRendererNote {
  description: string
  title: string
}

interface DioxusCoverageComponent {
  hasExample: boolean
  href: string
  name: string
}

export interface DioxusCoverageGroup {
  category: string
  components: DioxusCoverageComponent[]
}

interface RegistryComponentSummary {
  category: string
  name: string
}

/** Cargo's default caret requirement for the released crate, such as `1.0` for 1.0.3. */
const crateRequirement = releaseManifest.release.dioxus.version.split('.').slice(0, 2).join('.')

export const dioxusCrate = {
  dioxusMinimum: '0.7.10',
  dioxusVersion: '0.7',
  msrv: '1.88',
  name: 'lumen-dioxus',
  requirement: crateRequirement
} as const

export const dioxusGuideHref = '/docs/frameworks/dioxus'

export const dioxusSummary =
  'Rust components for Dioxus 0.7 that render the same markup and stylesheet as the React adapter on web, desktop, mobile, and Dioxus Native.'

export const dioxusInstallCommand = `cargo add ${dioxusCrate.name}`

export const dioxusCargoToml = `[dependencies]
dioxus = { version = "${dioxusCrate.dioxusVersion}", features = ["web"] }
${dioxusCrate.name} = "${dioxusCrate.requirement}"`

export const dioxusQuickStart = `use dioxus::prelude::*;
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
                            aria_label: "Notifications",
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
}`

export const dioxusCliInstallCommand = 'cargo install dioxus-cli'

export const dioxusRenderers: DioxusRenderer[] = [
  {
    exampleCommand: 'dx serve --example web --features web-example --platform web',
    features: '["web"]',
    id: 'web',
    label: 'Web',
    runCommands: ['dx serve --platform web'],
    target: 'Browsers, compiled to WebAssembly'
  },
  {
    exampleCommand: 'cargo run --example desktop --features desktop-example',
    features: '["desktop"]',
    id: 'desktop',
    label: 'Desktop',
    runCommands: ['dx serve --platform desktop'],
    target: 'macOS, Windows, and Linux in the system webview'
  },
  {
    features: '["mobile"]',
    id: 'mobile',
    label: 'Mobile',
    runCommands: ['dx serve --platform ios', 'dx serve --platform android'],
    target: 'iOS and Android in the system webview'
  },
  {
    exampleCommand: 'cargo run --example gallery --features native-example',
    features: '["native"]',
    id: 'native',
    label: 'Dioxus Native',
    runCommands: ['cargo run'],
    target: 'Native windows drawn by the Blitz engine, without a webview'
  },
  {
    exampleCommand: 'cargo run --example ssr > lumen.html',
    features: '["ssr"]',
    id: 'ssr',
    label: 'Server rendering',
    runCommands: ['cargo run'],
    target: 'HTML strings for servers and static sites'
  }
]

export const dioxusServerRendering = `use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

fn main() {
    let html = dioxus::ssr::render_element(rsx! {
        LumenStyles {}
        Button { "Upgrade" }
    });

    println!("{html}");
}`

export const dioxusThemePresets = [
  'Default',
  'Classic',
  'Paper',
  'Luminous',
  'Voltage',
  'Signal',
  'Studio',
  'Mono',
  'Aura',
  'Dots'
] as const

export const dioxusThemeExample = `use dioxus::prelude::*;
use lumen_dioxus::prelude::*;

#[component]
fn App() -> Element {
    let mut scheme = use_signal(|| LumenScheme::Light);

    rsx! {
        LumenStyles {}
        LumenTheme { scheme: scheme(), preset: LumenPreset::Paper,
            Button { onclick: move |_| scheme.set(scheme().toggled()), "Toggle dark mode" }

            // Nest a theme to style one section differently.
            LumenTheme { scheme: LumenScheme::Dark, preset: LumenPreset::Voltage,
                Card { CardContent { "Always dark" } }
            }
        }
    }
}`

export const dioxusIconExample = `rsx! {
    // Constants work with or without the icon-names feature.
    Icon { icon: &icons::lucide::TRASH, label: "Delete" }
    // Runtime names require the default icon-names feature.
    Icon { name: "trash", size: IconSize::Lg }
    // Brand icons need the brand-icons feature.
    Icon { name: "brand:github", label: "GitHub" }
}`

export const dioxusBrandIconsToml = `[dependencies]
${dioxusCrate.name} = { version = "${dioxusCrate.requirement}", features = ["brand-icons"] }`

export const dioxusRendererNotes: DioxusRendererNote[] = [
  {
    description:
      'Dioxus Native reports clicks, mouse movement, keyboard input, and text edits. Hover cards can open on click. Use a controlled open prop for tooltips and controlled values for scroll-linked components. In Tabs, arrow keys move the selection while DOM focus stays on the original trigger.',
    title: 'Events and focus'
  },
  {
    description:
      'Charts and icons use colors from the nearest LumenTheme. For custom colors, pass the same ThemeBuilderTokens to native_svg_palette and theme_builder_style. CSS alone cannot reach isolated SVG images. Use action menus, legends, and data tables to explore values because SVG marks cannot receive clicks.',
    title: 'SVG icons and charts'
  },
  {
    description:
      'Checkbox and Switch render as buttons with their respective ARIA roles and aria-checked state. Native draws the check marks and switch thumbs as child elements. A named, checked control also renders a hidden input so forms submit its value.',
    title: 'Checkbox and Switch'
  },
  {
    description:
      'Input and Textarea placeholders do not show on Dioxus Native yet. Keep a visible Label on every field.',
    title: 'Placeholders'
  },
  {
    description: 'Glass surfaces need backdrop-filter, which Dioxus Native draws only with its Skia renderer.',
    title: 'Glass'
  },
  {
    description:
      'The Aura brand gradient is a plain three-stop linear-gradient layered over the solid brand color, and the glow elevation is made of box shadows. Dioxus Native draws both; a renderer that cannot draw the gradient shows the solid brand color.',
    title: 'Brand gradients'
  },
  {
    description:
      'Dialogs, popovers, menus, and other floating panels stay in the component tree instead of the browser top layer, placed by Lumen CSS. A transparent dismiss layer closes them on an outside click, and Escape closes them from the focused panel.',
    title: 'Floating panels'
  },
  {
    description:
      'Clipboard access, scroll observers, contenteditable editing, and Rive animations run through dioxus::document::eval in browsers and webviews. Dioxus Native has no JavaScript engine, so those enhancements are skipped there.',
    title: 'Web-only APIs'
  }
]

export const dioxusExampleCommands = `git clone https://github.com/santi020k/lumen.git
cd lumen/packages/dioxus

# Every component on Dioxus Native
cargo run --example gallery --features native-example

# The same gallery in a desktop webview
cargo run --example desktop --features desktop-example

# The same gallery in the browser (needs the Dioxus CLI)
dx serve --example web --features web-example --platform web

# A Lumen page rendered to an HTML file
cargo run --example ssr > lumen.html`

export const dioxusLinks: DioxusLink[] = [
  {
    description: 'API reference for every component, prop, and option enum.',
    href: 'https://docs.rs/lumen-dioxus',
    label: 'docs.rs'
  },
  {
    description: 'Published versions, features, and download statistics.',
    href: 'https://crates.io/crates/lumen-dioxus',
    label: 'crates.io'
  },
  {
    description: 'The crate README, examples, and renderer notes on GitHub.',
    href: 'https://github.com/santi020k/lumen/tree/main/packages/dioxus',
    label: 'Crate README'
  }
]

const dioxusExamples: ReadonlyMap<string, DioxusExample> = new Map(Object.entries(dioxusExampleData))

/** The compiled Dioxus example for a component, when the crate documents one. */
export const getDioxusExample = (name: string): string | undefined => dioxusExamples.get(name)?.code

/** Groups registry components by their registry category, both sorted by name. */
export const groupDioxusCoverage = (components: readonly RegistryComponentSummary[]): DioxusCoverageGroup[] => {
  const groups = new Map<string, DioxusCoverageComponent[]>()

  for (const component of components) {
    const group = groups.get(component.category) ?? []

    group.push({
      hasExample: dioxusExamples.has(component.name),
      href: `/docs/components/${toSlug(component.name)}`,
      name: component.name
    })

    groups.set(component.category, group)
  }

  return [...groups.entries()]
    .map(([category, entries]) => ({
      category,
      components: entries.sort((left, right) => left.name.localeCompare(right.name))
    }))
    .sort((left, right) => left.category.localeCompare(right.category))
}
