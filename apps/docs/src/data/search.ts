import { lumenComponentNames } from '@santi020k/lumen-core'

import type { DocsSearchItem } from '../lib/docs-search'
import { toSlug } from '../lib/routes'

import { getBlogPostHref, publishedBlogPosts } from './blog'
import { getChartGuide } from './chart-guides'
import { chartTopics } from './chart-topics'
import { dioxusCargoToml, dioxusCrate, dioxusGuideHref, dioxusInstallCommand, dioxusSummary } from './dioxus'
import {
  type ComponentDoc,
  componentDocs,
  elementsApiReference,
  frameworkGuides,
  frameworkSetups,
  glassSurfaceExamples,
  globalStyleSetups,
  runtimeEvents,
  themeSetups
} from './docs'
import { gpuiCargoToml, gpuiCrate, gpuiPresets, gpuiSummary, lumenGpuiWidgets } from './gpui'
import { publishedGuides } from './guides'
import { mcpGuideTopics } from './mcp-guides'
import { getNativeComponentsForPlatform } from './native-components'
import { nativeGuidePlatforms, nativeGuideTopics } from './native-guide-topics'
import { allPackageGuides, worldMapTopics } from './package-guides'
import { platformGuides } from './platforms'
import { reactHookGuides } from './react-hooks'
import { lumen7 } from './release-state'
import { visualGuideHref, visualGuides } from './visual-guides'

const canonicalComponentNames = new Set<string>(lumenComponentNames)

const normalizeKeywords = (...values: string[]): string =>
  values
    .join(' ')
    .replaceAll(/["'{}[\]|,]/g, ' ')
    .replaceAll(/\s+/g, ' ')
    .trim()
    .toLowerCase()

const chartKeywords = (name: string): string => {
  const guide = getChartGuide(name)

  return guide ? `${guide.question} ${guide.category}` : ''
}

export const componentItems: DocsSearchItem[] = componentDocs.map(component => ({
  category: component.category,
  description: component.summary,
  href: `/docs/components/${toSlug(component.name)}`,
  keywords: normalizeKeywords(
    chartKeywords(component.name),
    component.name,
    component.category,
    component.summary,
    component.guidance?.when ?? '',
    component.guidance?.distinction ?? '',
    component.glass ? 'glass surface' : '',
    canonicalComponentNames.has(component.name) ? 'canonical component primitive' : ''
  ),
  title: component.name,
  type: 'Component'
}))

const propItems: DocsSearchItem[] = componentDocs.flatMap(component =>
  component.apiReference.map(row => ({
    category: component.name,
    description: row.description,
    href: `/docs/components/${toSlug(component.name)}#api-title`,
    keywords: normalizeKeywords(component.name, row.attribute, row.values, row.defaultValue, row.description),
    title: `${component.name}: ${row.attribute}`,
    type: 'Prop' as const
  }))
)

const keyboardItemsFor = (component: ComponentDoc): DocsSearchItem[] =>
  (component.keyboardInteractions ?? []).map(row => ({
    category: component.name,
    description: row.action,
    href: `/docs/components/${toSlug(component.name)}#keyboard-title`,
    keywords: normalizeKeywords(component.name, row.key, row.action, 'keyboard interaction shortcut'),
    title: `${component.name}: ${row.key}`,
    type: 'Recipe' as const
  }))

const keyboardItems: DocsSearchItem[] = componentDocs.flatMap(keyboardItemsFor)

const eventItems: DocsSearchItem[] = runtimeEvents.map(event => {
  const owner = componentDocs.find(component =>
    component.runtimeEvents?.some(item => item.name === event.name && item.target === event.target)
  )

  return {
    category: owner?.name ?? 'Runtime',
    description: event.when,
    href: owner ? `/docs/components/${toSlug(owner.name)}#runtime-events-title` : '/docs',
    keywords: normalizeKeywords(event.name, event.target, event.detail, event.when),
    title: event.name,
    type: 'Event' as const
  }
})

const recipeItems: DocsSearchItem[] = [
  {
    category: 'Native guides',
    description:
      'Set up Apple Watch and Wear OS apps with complete examples, wearable themes, and simulator instructions.',
    href: '/docs/wearables',
    keywords:
      'watch wearables apple watchos wear os swiftui compose LumenWearTheme installation setup simulator rotary always on',
    title: 'Watch and wearables',
    type: 'Recipe'
  },
  {
    category: 'Packages',
    description: 'Find Lumen install commands, registries and setup guides for your platform.',
    href: '/docs/packages',
    keywords: 'npm swiftpm maven cargo ohpm install packages adapters foundations integrations',
    title: 'Package directory',
    type: 'Recipe'
  },
  ...allPackageGuides.map(pkg => ({
    category: 'Packages',
    description: `${pkg.packageName}: ${pkg.description}`,
    href: `/docs/packages#${pkg.slug}`,
    keywords: normalizeKeywords(pkg.name, pkg.packageName, pkg.group, pkg.manager, pkg.command, 'install'),
    title: pkg.name,
    type: 'Recipe' as const
  })),
  ...worldMapTopics.slice(0, 2).map(topic => ({
    category: 'WorldMap guides',
    description: topic.description,
    href: topic.href,
    keywords: normalizeKeywords(topic.label, topic.description, 'zoom drag fit visited countries'),
    title: topic.label,
    type: 'Recipe' as const
  })),
  ...chartTopics.map(topic => ({
    category: 'Data visualization',
    description: topic.description,
    href: topic.href,
    keywords: normalizeKeywords('chart visualization', topic.label, topic.description),
    title: `Charts: ${topic.label}`,
    type: 'Recipe' as const
  })),
  ...mcpGuideTopics.slice(1).map(topic => ({
    category: 'AI integration',
    description: topic.description,
    href: topic.href,
    keywords: normalizeKeywords('mcp tools resources clients plugin', topic.label, topic.description),
    title: `MCP: ${topic.label}`,
    type: 'Recipe' as const
  })),
  ...nativeGuideTopics.map(topic => ({
    category: 'Native guides',
    description: topic.description,
    href: topic.href,
    keywords: normalizeKeywords(topic.platform, topic.title, topic.description),
    title: topic.title,
    type: 'Recipe' as const
  })),
  {
    category: 'React Hooks',
    description: 'Browse 19 behavior hooks by task and open their focused API guides.',
    href: '/docs/frameworks/react/hooks',
    keywords: 'react hooks state controllers overlays forms selection',
    title: 'React hooks',
    type: 'Recipe'
  },
  {
    category: 'Getting started',
    description: 'Install Lumen, load the shared stylesheet, and choose Astro, React, or Elements.',
    href: '/docs/web#installation',
    keywords: normalizeKeywords('install setup getting started framework package astro react elements stylesheet'),
    title: 'Install and use Lumen',
    type: 'Recipe'
  },
  {
    category: 'Web integrations',
    description:
      'Use Tailwind CSS v4 alongside Lumen components with semantic colors, responsive utilities, and predictable cascade layers.',
    href: '/docs/web/tailwind',
    keywords: 'tailwind css utilities theme inline layers preflight astro react elements class className dark mode',
    title: 'Tailwind CSS with Lumen',
    type: 'Recipe'
  },
  ...platformGuides.map(guide => ({
    category: 'Platform documentation',
    description: guide.summary,
    href: guide.href,
    keywords: normalizeKeywords(
      guide.label,
      guide.packageName,
      guide.status,
      guide.summary,
      guide.components.join(' '),
      guide.principles.map(principle => `${principle.title} ${principle.description}`).join(' '),
      guide.theme
        ? `theme appearance light dark system semantic colors ${guide.theme.description} ${guide.theme.note}`
        : ''
    ),
    title: guide.title,
    type: 'Recipe' as const
  })),
  {
    category: 'Forms',
    description: 'Build accessible native-first forms with shared fields, errors, summaries, and submission states.',
    href: '/docs/web/consumer-workflows',
    keywords: normalizeKeywords(
      'consumer workflows exact amounts formatted money validation server errors records row actions dialog focus activity feed'
    ),
    title: 'Consumer workflows',
    type: 'Recipe'
  },
  {
    category: 'Forms',
    description: 'Build accessible native-first forms with shared fields, errors, summaries, and submission states.',
    href: '/docs/forms',
    keywords: normalizeKeywords('forms field label error summary validation submission native FormData accessibility'),
    title: 'Lumen form system',
    type: 'Recipe'
  },
  {
    category: 'Forms',
    description:
      'Register native Lumen controls and connect composite controls through optional React Hook Form adapters.',
    href: '/docs/forms/react-hook-form',
    keywords: normalizeKeywords('react hook form RHF register controller useController adapter validation errors'),
    title: 'React Hook Form integration',
    type: 'Recipe'
  },
  {
    category: 'Forms',
    description: 'Submit Lumen forms to Astro Actions and render normalized server validation errors.',
    href: '/docs/forms/astro-actions',
    keywords: normalizeKeywords('Astro Actions form POST server validation ActionInputError getActionResult multipart'),
    title: 'Astro Actions forms',
    type: 'Recipe'
  },
  {
    category: 'Forms',
    description: 'Use form-associated Lumen custom elements with FormData, reset, validity, and native fallbacks.',
    href: '/docs/forms/elements',
    keywords: normalizeKeywords(
      'web components elements ElementInternals form associated FormData reset validity custom elements'
    ),
    title: 'Elements forms',
    type: 'Recipe'
  },
  {
    category: 'Interaction',
    type: 'Recipe',
    href: '/docs/visual-playground',
    keywords: 'motion animation effects aurora mesh spotlight reduced motion AI prompt streaming approval',
    title: 'Visual guides',
    description: 'Explore coordinated motion, visual effects and AI surfaces.'
  },
  ...visualGuides.map(guide => ({
    category: 'Interaction',
    type: 'Recipe' as const,
    href: visualGuideHref(guide.id),
    keywords: normalizeKeywords(guide.label, ...guide.components),
    title: `${guide.label} guide`,
    description: guide.description
  })),
  {
    category: 'Motion',
    description:
      'Combine live components, motion, effects and themes. Share a scene or explore Modal Studio and other demos.',
    href: '/playground',
    keywords: normalizeKeywords(
      'interactions animation motion effects themes components thread liquid living icons voice recorder audio dots studio'
    ),
    title: 'Playground Studio',
    type: 'Recipe'
  },
  {
    category: 'Interaction',
    description: 'Try responsive dialogs, glass surfaces, guided steps and error recovery.',
    href: '/playground#modals',
    keywords: normalizeKeywords('modal dialog confirmation settings share sign in onboarding alert sheet'),
    title: 'Modal Studio',
    type: 'Recipe'
  },
  {
    category: 'Forms',
    description: 'Compare six field styles and label positions on a login, checkout, settings page or dashboard.',
    href: '/playground#forms',
    keywords: normalizeKeywords(
      'forms inputs field variants labels appearance controls states themes soft inset login checkout settings dashboard filters'
    ),
    title: 'Form playground',
    type: 'Recipe'
  },
  {
    category: 'Components',
    description: 'Try charts, counters, commands and forms together in a dashboard with theme and motion controls.',
    href: '/docs/web/gallery',
    keywords: normalizeKeywords('interactive gallery dashboard motion theme workflow'),
    title: 'Component gallery',
    type: 'Recipe'
  },
  {
    category: 'Motion',
    description: 'Preview presence presets, disclosure transitions, feedback, and list changes with reduced motion.',
    href: '/docs/motion-playground',
    keywords: normalizeKeywords('motion animation presence enter exit fade scale slide reduced disclosure list'),
    title: 'Motion playground',
    type: 'Recipe'
  },
  {
    category: 'Media',
    description: 'Try selection, reorder, comparison, inspection, adjustments and cancellable preparation in Studio.',
    href: '/docs/studio-media-workspaces',
    keywords: normalizeKeywords(
      'studio media photo editor selection filmstrip comparison viewport zoom pan export processing retry'
    ),
    title: 'Studio media workspaces',
    type: 'Recipe'
  },
  {
    category: 'Themes',
    description: 'Create a scoped stylesheet, use several themes on a website, and share a versioned theme.',
    href: '/docs/web/themes',
    keywords: normalizeKeywords(
      'custom community theme author download share publish CSS package nested light dark preset Harbor'
    ),
    title: 'Create and share a web theme',
    type: 'Recipe'
  },
  {
    category: 'Themes',
    description: 'Generate theme tokens from a hue, preview Lumen components, and copy CSS.',
    href: '/docs/theme-playground',
    keywords: normalizeKeywords('theme playground hue accent dark light createThemeFromHue tokens css export preview'),
    title: 'Theme playground',
    type: 'Recipe'
  },
  {
    category: 'Themes',
    description: 'Generate light and dark colors from a brand seed and apply them on top of any preset.',
    href: '/docs/palettes',
    keywords: normalizeKeywords(
      'palette generator brand seed accent neutral monochrome ink createLumenPalette exportLumenPaletteCss data-lumen-palette starters field clay kinjar studio gradient'
    ),
    title: 'Palette generator',
    type: 'Recipe'
  },
  {
    category: 'Themes',
    description:
      'Preview Dots in light and dark, apply the preset to a page or section, and show photo backup progress.',
    href: '/docs/dots',
    keywords: normalizeKeywords(
      'dots theme dot matrix halftone orange geist pill progress status skeleton loading preset astro DotProgress DotStatus'
    ),
    title: 'Dots theme',
    type: 'Recipe'
  },
  {
    category: 'Themes',
    description:
      'Use the Aura theme for AI and developer tools, or layer a brand gradient over filled brand controls with --ui-brand-fill.',
    href: '/docs/web#brand-gradient-fills',
    keywords: normalizeKeywords(
      'aura theme brand gradient fill ui-brand-fill glow elevation geist violet blue ai developer tools contrast forced colors solid fallback'
    ),
    title: 'Aura and brand gradient fills',
    type: 'Recipe'
  },
  {
    category: 'Figma',
    description:
      'Find the Lumen UI Library, Templates, and Playgrounds on Figma Community, and learn how design maps to code.',
    href: '/docs/figma',
    keywords: normalizeKeywords(
      'figma community library v5 templates playgrounds design files variables tokens color radius cover foundations components variants code connect plugin export setup design review handoff astro react web components native swiftui compose'
    ),
    title: 'Lumen Figma library',
    type: 'Recipe'
  },
  {
    category: 'AI integration',
    description:
      'Install the portable Lumen UI Agent Skill for Codex, Claude Code, Cursor, Windsurf, and other compatible AI coding tools.',
    href: '/docs/ai-skill',
    keywords: normalizeKeywords(
      'ai agent skill skills install codex claude code cursor windsurf gemini github copilot native ui design system npx skills add'
    ),
    title: 'Lumen AI skill',
    type: 'Recipe'
  },
  {
    category: 'AI integration',
    description:
      'Connect the Lumen MCP catalog to Codex, Claude, Cursor, VS Code, Devin Desktop, Zed, Gemini CLI, Cline, or Continue, locally or through the hosted endpoint.',
    href: '/docs/mcp/clients#setup-title',
    keywords: normalizeKeywords(
      'mcp client setup configuration cursor vscode visual studio code copilot windsurf devin zed gemini cline continue hosted endpoint streamable http one click install target scoped tools'
    ),
    title: 'Connect Lumen to your coding agent',
    type: 'Recipe'
  },
  {
    category: 'AI integration',
    description:
      'Install Lumen UI in ChatGPT or Codex to use the workflow skill and hosted, read-only component catalog.',
    href: '/docs/mcp/clients#plugin-title',
    keywords: normalizeKeywords(
      'openai chatgpt codex plugin plugins directory install lumen ui skill mcp hosted catalog'
    ),
    title: 'Lumen UI plugin for ChatGPT and Codex',
    type: 'Recipe'
  },
  {
    category: 'AI integration',
    description:
      'Connect the Lumen MCP server so AI agents can list components, read real source and props, and follow Lumen tokens and rules.',
    href: '/docs/mcp',
    keywords: normalizeKeywords(
      'mcp model context protocol ai agent claude cursor server tools list components get component search tokens rules llms stdio npx'
    ),
    title: 'Lumen MCP server',
    type: 'Recipe'
  },
  ...publishedGuides.map(guide => ({
    category: 'Guides',
    description: guide.description,
    href: guide.href,
    keywords: normalizeKeywords('guide tutorial', guide.title, guide.description),
    title: guide.title,
    type: 'Recipe' as const
  })),
  ...publishedBlogPosts.map(post => ({
    category: 'Blog',
    description: post.description,
    href: getBlogPostHref(post),
    keywords: normalizeKeywords('blog article post', post.title, post.description, post.tags.join(' ')),
    title: post.title,
    type: 'Recipe' as const
  })),
  {
    category: 'Community',
    description: 'Explore public projects built with Lumen, submit your work, and share adoption feedback.',
    href: '/community',
    keywords: normalizeKeywords(
      'community showcase built with lumen submit project survey feedback updates newsletter'
    ),
    title: 'Lumen community',
    type: 'Recipe'
  },
  {
    category: 'Community',
    description: 'Suggest improvements, report bugs, ask questions, and follow accepted work through a release.',
    href: '/support',
    keywords: normalizeKeywords(
      'feedback support help bug accessibility question idea suggestion discussion roadmap vote release'
    ),
    title: 'Feedback & support',
    type: 'Recipe'
  },
  {
    category: 'Adoption',
    description: 'Evaluate Lumen on a production-shaped surface and share product-team requirements.',
    href: '/teams',
    keywords: normalizeKeywords(
      'teams adoption evaluation proof of concept migration design system product requirements enterprise'
    ),
    title: 'Lumen for teams',
    type: 'Recipe'
  },
  {
    category: 'Guides',
    description:
      'Five React UI libraries with their agent skills and MCP servers, three runs each: tokens, time, cost, checks and axe results.',
    href: '/benchmark',
    keywords: normalizeKeywords(
      'benchmark ai agent claude code tokens cost comparison shadcn material ui mui ant design antd mantine mcp skill accessibility axe'
    ),
    title: 'UI library benchmark for AI coding agents',
    type: 'Recipe'
  },
  {
    category: 'Foundations',
    description: 'Browse the full Lucide icon set available through the Lumen Icon component and copy icon names.',
    href: '/docs/icons',
    keywords: normalizeKeywords('icons lucide icon component name alias search catalog svg glyph symbol foundations'),
    title: 'Icons catalog',
    type: 'Recipe'
  },
  {
    category: 'Foundations',
    description: 'Search the optional Font Awesome Free brand catalog and copy namespaced Lumen icon names.',
    href: '/docs/brand-icons',
    keywords: normalizeKeywords('brand icons logos font awesome company product marks namespaced catalog'),
    title: 'Brand icons catalog',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description: 'Choose a version upgrade guide, review breaking changes, and verify your application.',
    href: '/docs/migrations',
    keywords: normalizeKeywords('migration upgrade versions breaking changes rollback'),
    title: 'Migration guides',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description: 'Migrate v1 runtime imports, sizing, toast viewports, native dates, and Swift enums.',
    href: '/docs/migrations/v1-to-v2',
    keywords: normalizeKeywords('migration upgrade v1 v2 version 1 version 2 runtime size toast dates Swift rollback'),
    title: 'Migrating from Lumen 1 to Lumen 2',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description: 'Upgrade v2 dependencies and handle the expanded Swift icon enum before rebuilding.',
    href: '/docs/migrations/v2-to-v3',
    keywords: normalizeKeywords(
      'migration upgrade v2 v3 version 2 version 3 Swift icons package dependencies rollback'
    ),
    title: 'Migrating from Lumen 2 to Lumen 3',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description: 'Review v4 spacing, component behavior, native signatures, and consumer checks.',
    href: '/docs/migrations/v3-to-v4',
    keywords: normalizeKeywords('migration upgrade v3 v4 version 3 version 4 spacing focus dates native rollback'),
    title: 'Migrating from Lumen 3 to Lumen 4',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description:
      'Update packages, run lumen doctor, replace removed surfaces, and adopt the new default design or keep Lumen Classic.',
    href: '/docs/migrations/v5-to-v6',
    keywords: normalizeKeywords(
      'migration upgrade v5 v6 version 5 version 6 lumen 6 doctor removed aliases card glass phone countries icons popconfirm select data table selection classic default design rollback'
    ),
    title: 'Migrating from Lumen 5 to Lumen 6',
    type: 'Recipe'
  },
  {
    category: 'Foundations',
    description: 'Use bundled fonts, customize interface and code typography, and register native font families.',
    href: '/docs/fonts',
    keywords: normalizeKeywords(
      'fonts typography inter manrope montserrat bricolage grotesque geist aura woff2 mono font family'
    ),
    title: 'Fonts and typography',
    type: 'Recipe'
  },
  {
    category: 'Foundations',
    description: 'Keep the Lumen 5 appearance on Lumen 6 with the opt-in Classic theme on web and native.',
    href: '/docs/classic',
    keywords: normalizeKeywords(
      'lumen classic theme preset lumen 5 look legacy appearance warm teal montserrat keep old design'
    ),
    title: 'Lumen Classic',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description:
      'Upgrade to runtime-only adapters and async Astro enhancement; adopt component CSS and editable recipes.',
    href: '/docs/migrations/v4-to-v5',
    keywords: normalizeKeywords(
      'migration upgrade v4 v5 version 4 version 5 modular selective CSS CLI async runtime recipes rollback'
    ),
    title: 'Migrating from Lumen 4 to Lumen 5',
    type: 'Recipe'
  },
  {
    category: 'Migrations',
    description: 'Plan a v7 upgrade by platform, replace removed imports and verify the result with the CLI.',
    href: '/docs/migrations/v6-to-v7',
    keywords: normalizeKeywords(
      'migration v6 v7 version 6 version 7 upgrade lumen 7 doctor audit-consumer phone icons charts SwiftUI fonts safe area'
    ),
    title: `Migrating from Lumen 6 to ${lumen7.title}`,
    type: 'Recipe'
  },
  {
    category: 'Releases',
    description: 'Read the v7 release notes for web, React Native, SwiftUI, Compose, Dioxus, GPUI and MCP.',
    href: '/docs/whats-new/v7',
    keywords: normalizeKeywords(
      'whats new v7 lumen 7 version 7 release notes changes highlights language toggle site header search'
    ),
    title: `What's new in ${lumen7.title}`,
    type: 'Recipe'
  },
  {
    category: 'Releases',
    description: 'Discover new v6 components, design changes, product workflows, Dioxus, and native improvements.',
    href: '/docs/whats-new',
    keywords: normalizeKeywords(
      'whats new lumen v6 version 6 components highlights release default classic themes create workbenches dioxus native'
    ),
    title: "What's new in Lumen 6",
    type: 'Recipe'
  },
  {
    category: 'Releases',
    description: 'Follow new Lumen components, improvements, and fixes across every framework package.',
    href: '/changelog',
    keywords: normalizeKeywords('changelog release notes releases versions updates new fixes migration history'),
    title: 'Lumen changelog',
    type: 'Recipe'
  },
  ...frameworkSetups.map(setup => ({
    category: 'Framework setup',
    description: setup.note,
    href: `/docs/frameworks/${setup.id}#install-title`,
    keywords: normalizeKeywords(setup.label, setup.packageName, setup.note, setup.usage),
    title: `${setup.label} setup`,
    type: 'Recipe' as const
  })),
  ...frameworkGuides.map(guide => ({
    category: 'Framework guides',
    description: guide.body.join(' '),
    href: `/docs/frameworks/${guide.id}`,
    keywords: normalizeKeywords(guide.title, guide.packageName, guide.body.join(' '), guide.code),
    title: `${guide.title} framework guide`,
    type: 'Recipe' as const
  })),
  {
    category: 'Framework setup',
    description: `Add ${dioxusCrate.name} with Cargo, then pick the web, desktop, mobile, Dioxus Native, or server renderer.`,
    href: `${dioxusGuideHref}#install-title`,
    keywords: normalizeKeywords(
      'Dioxus Rust cargo crate crates.io',
      dioxusCrate.name,
      dioxusInstallCommand,
      dioxusCargoToml
    ),
    title: 'Dioxus setup',
    type: 'Recipe'
  },
  {
    category: 'Framework guides',
    description: dioxusSummary,
    href: dioxusGuideHref,
    keywords: normalizeKeywords(
      'Dioxus Rust Blitz Native WebAssembly wasm desktop mobile ssr LumenStyles LumenTheme',
      dioxusCrate.name,
      dioxusSummary
    ),
    title: 'Dioxus framework guide',
    type: 'Recipe'
  },
  {
    category: 'Framework setup',
    description: `Install ${gpuiCrate.name} with Cargo and choose a GPUI runtime, font and icon features.`,
    href: '/docs/frameworks/gpui#install-title',
    keywords: normalizeKeywords('GPUI Rust Cargo crates.io lumen-gpui-fonts', gpuiCrate.name, gpuiCargoToml),
    title: 'GPUI setup',
    type: 'Recipe'
  },
  {
    category: 'Framework guides',
    description: gpuiSummary,
    href: '/docs/frameworks/gpui',
    keywords: normalizeKeywords(
      'GPUI Rust desktop gpui-component gpui-kit lumen-gpui lumen-gpui-ce Community Edition',
      gpuiCrate.name,
      ...gpuiPresets.flatMap(row => [row.preset, row.font]),
      ...lumenGpuiWidgets.map(row => row.widget)
    ),
    title: 'GPUI framework guide',
    type: 'Recipe'
  },
  ...reactHookGuides.map(hook => ({
    category: 'React Hooks',
    description: hook.description,
    href: hook.href,
    keywords: normalizeKeywords(hook.name, hook.description, 'react hook use state'),
    title: hook.name,
    type: 'Recipe' as const
  })),
  ...elementsApiReference.map(api => ({
    category: 'Elements API',
    description: api.description,
    href: `/docs/frameworks/elements#${api.name}`,
    keywords: normalizeKeywords(api.name, api.description, 'elements web components api'),
    title: api.name,
    type: 'Recipe' as const
  })),
  ...globalStyleSetups.map(setup => ({
    category: 'Shared stylesheet',
    description: setup.description,
    href: '/docs/web#global-styles',
    keywords: normalizeKeywords(setup.label, setup.description, setup.code, 'styles css tailwind'),
    title: setup.label,
    type: 'Recipe' as const
  })),
  ...themeSetups.map(setup => ({
    category: 'Themes',
    description: setup.description,
    href: '/docs/web#themes',
    keywords: normalizeKeywords(setup.label, setup.description, setup.code, 'theme tokens'),
    title: setup.label,
    type: 'Recipe' as const
  })),
  ...glassSurfaceExamples.map(example => ({
    category: 'Glassmorphism',
    description: example.description,
    href: '/docs/web#glassmorphism',
    keywords: normalizeKeywords(example.label, example.description, example.code, 'glass surface blur'),
    title: example.label,
    type: 'Recipe' as const
  }))
]

const nativeComponentItems: DocsSearchItem[] = nativeGuidePlatforms.flatMap(platform =>
  getNativeComponentsForPlatform(platform).map(component => ({
    category: `${platform}: ${component.category}`,
    description: component.summary,
    href: `/docs/${platform}/components/${component.slug}`,
    keywords: normalizeKeywords(platform, component.name, component.category, component.summary, component.guidance),
    title: `${component.name} (${platform})`,
    type: 'Component' as const
  }))
)

export const docsSearchIndex: DocsSearchItem[] = [
  {
    category: 'Getting started',
    type: 'Recipe',
    href: '/create',
    title: 'Create a Lumen project',
    description: 'Choose a framework, theme and starter.',
    keywords: 'create init expo native setup starter'
  },
  {
    category: 'Theming',
    type: 'Recipe',
    href: '/docs/theme-packs',
    title: 'Portable theme packs',
    description: 'Validate paired modes and export web, Figma and native configuration.',
    keywords: 'theme pack figma swift compose react native export'
  },
  {
    category: 'Accessibility',
    type: 'Recipe',
    href: '/docs/accessibility-evidence',
    title: 'Accessibility evidence',
    description: 'Verification scope and reproducible assistive technology observations.',
    keywords: 'keyboard VoiceOver NVDA TalkBack testing evidence'
  },
  {
    category: 'Workflows',
    type: 'Recipe',
    href: '/docs/web/changelog-and-notifications',
    title: 'Changelog and notification recipes',
    description: 'Release history with Timeline and a notification bell with Popover.',
    keywords: 'changelog release notes version history notification bell unread count inbox'
  },
  {
    category: 'Workflows',
    type: 'Recipe',
    href: '/docs/web/workbenches',
    title: 'Product workbenches',
    description: 'Editable records, AI conversations and collection movement.',
    keywords: 'editing records ai chat workbench collection reorder'
  },
  ...componentItems,
  ...nativeComponentItems,
  ...propItems,
  ...keyboardItems,
  ...eventItems,
  ...recipeItems
]
