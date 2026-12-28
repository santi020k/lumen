import { createThemeFromHue, exportThemeBuilderCss } from '@santi020k/lumen-core'

import { isApplicationTemplate, type LumenCreateConfig } from './create.js'
import { type LumenStarterRelease, lumenStarterToolchains } from './create-native.js'
import type { LumenRegistryFile } from './registry-types.js'

const templateExports = {
  'analytics-dashboard': 'AnalyticsDashboardTemplate',
  'saas-admin': 'SaasAdminTemplate',
  'auth-onboarding': 'AuthOnboardingTemplate'
} as const

const json = (value: unknown): string => `${JSON.stringify(value, null, 2)}\n`

const starterAppearance = ({ theme, scheme }: LumenCreateConfig): string =>
  `data-theme="${theme === 'santi020k' ? 'santi020k' : 'lumen'}-${scheme}" data-lumen-scheme="${scheme}"` +
  (theme === 'paper' || theme === 'glass' ? ` data-lumen-preset="${theme}"` : '')

const themeCss = (config: LumenCreateConfig): string => {
  const theme =
    config.theme === 'custom'
      ? exportThemeBuilderCss(
          createThemeFromHue(config.hue, { accentHue: config.accentHue, scheme: config.scheme }),
          config.scheme
        )
      : ''

  return `${theme}
* { box-sizing: border-box; }
body { margin: 0; background: hsl(var(--canvas)); color: hsl(var(--ink)); font-family: system-ui, sans-serif; }
.starter { max-inline-size: 64rem; margin-inline: auto; padding: clamp(1rem, 4vw, 3rem); }
.starter-actions { display: flex; flex-wrap: wrap; gap: var(--ui-space-related); }
footer { padding: 1rem; text-align: center; }
`
}

const starterCoreDependency = (config: LumenCreateConfig, release: LumenStarterRelease) => {
  const { framework, template } = config
  const usesCore = isApplicationTemplate(template) || (framework !== 'elements' && template in templateExports)

  return usesCore ? { '@santi020k/lumen-core': release.npm['@santi020k/lumen-core'] } : {}
}

const astroStarter = (config: LumenCreateConfig, release: LumenStarterRelease): LumenRegistryFile[] => {
  const blank = config.template === 'blank'

  return [
    {
      path: 'package.json',
      source: json({
        name: 'my-lumen-app',
        version: '0.0.0',
        private: true,
        type: 'module',
        scripts: { dev: 'astro dev', build: 'astro build', preview: 'astro preview' },
        dependencies: {
          '@santi020k/lumen-astro': release.npm['@santi020k/lumen-astro'],
          ...starterCoreDependency(config, release),
          astro: lumenStarterToolchains.astro
        }
      })
    },
    {
      path: 'astro.config.mjs',
      source: "import { defineConfig } from 'astro/config'\nexport default defineConfig({})\n"
    },
    { path: 'tsconfig.json', source: json({ extends: 'astro/tsconfigs/strict' }) },
    {
      path: 'src/pages/index.astro',
      source: `---
import { ButtonLink, Card, Link } from '@santi020k/lumen-astro'
import UIPrimitives from '@santi020k/lumen-astro/runtime'
import '@santi020k/lumen-astro/styles.css'
import '../theme.css'
${blank ? '' : `import Starter from '../lumen/${config.template}.astro'`}
---
<!doctype html>
<html lang="en" ${starterAppearance(config)}>
  <head><meta charset="utf-8" /><meta name="viewport" content="width=device-width" /><title>My Lumen app</title><meta name="description" content="A new application built with Lumen UI." /></head>
  <body>
    ${blank ? '<main class="starter"><Card><h1>Your next idea starts here.</h1><p>Accessible primitives. Your own application.</p><ButtonLink href="https://lumen.santi020k.com/docs">Start building</ButtonLink></Card></main>' : '<Starter />'}
    <footer><Link href="https://santi020k.com">Santiago Molina</Link></footer>
    <UIPrimitives />
  </body>
</html>
`
    }
  ]
}

const viteManifest = (config: LumenCreateConfig, release: LumenStarterRelease): LumenRegistryFile => ({
  path: 'package.json',
  source: json({
    name: 'my-lumen-app',
    version: '0.0.0',
    private: true,
    type: 'module',
    scripts: {
      dev: 'vite',
      // Tauri needs icons/icon.png (Unix) and icons/icon.ico (Windows) before cargo builds the shell.
      build: `${config.template === 'desktop' ? 'node src-tauri/icons.mjs && ' : ''}tsc --noEmit && vite build`,
      preview: 'vite preview'
    },
    dependencies: {
      [`@santi020k/lumen-${config.framework}`]: release.npm[`@santi020k/lumen-${config.framework}`],
      ...starterCoreDependency(config, release),
      ...(config.framework === 'react'
        ? { react: lumenStarterToolchains.react, 'react-dom': lumenStarterToolchains.react }
        : {})
    },
    devDependencies: {
      vite: lumenStarterToolchains.vite,
      // Keep the compiler API for lumen add and doctor. Only the native compiler provides tsc.
      typescript: 'npm:@typescript/typescript6@~6.0.2',
      'typescript-7': lumenStarterToolchains.typescript7,
      ...(config.framework === 'react'
        ? {
            '@types/react': lumenStarterToolchains.reactTypes,
            '@types/react-dom': lumenStarterToolchains.reactDomTypes
          }
        : {})
    }
  })
})

const reactEntry = (config: LumenCreateConfig): string => {
  const blank = config.template === 'blank'

  const exported =
    config.template === 'blank' || config.template === 'settings' || isApplicationTemplate(config.template)
      ? 'StarterApp'
      : templateExports[config.template]

  return `import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { ButtonLink, Card, Link } from '@santi020k/lumen-react'
import '@santi020k/lumen-react/styles.css'
import './theme.css'
${isApplicationTemplate(config.template) ? "import './application.css'" : ''}
${config.template === 'blank' ? '' : `import { ${exported} as Starter } from './lumen/${config.template}'`}

const root = document.getElementById('root')
if (!root) throw new Error('Missing app root.')

createRoot(root).render(<StrictMode>
  ${blank ? '<main className="starter"><Card><h1>Your next idea starts here.</h1><p>Accessible primitives. Your own application.</p><ButtonLink href="https://lumen.santi020k.com/docs">Start building</ButtonLink></Card></main>' : '<Starter />'}
  <footer><Link href="https://santi020k.com">Santiago Molina</Link></footer>
</StrictMode>)
`
}

const elementsEntry = (
  config: LumenCreateConfig
): string => `${config.template === 'blank' ? "import { defineLumenElements } from '@santi020k/lumen-elements'\n" : ''}import '@santi020k/lumen-elements/styles.css'
import './theme.css'

${config.template === 'blank' ? 'defineLumenElements()' : '// The bundled HTML recipe registers Elements and initializes its data in a Vite module script.'}
`

const viteStarter = (
  config: LumenCreateConfig,
  release: LumenStarterRelease,
  templateMarkup: string
): LumenRegistryFile[] => {
  const isReact = config.framework === 'react'
  const blank =
    !isReact && config.template === 'blank'
      ? '<main class="starter"><lumen-card><h1>Your next idea starts here.</h1><p>Accessible primitives. Your own application.</p><lumen-link><a href="https://lumen.santi020k.com/docs">Start building</a></lumen-link></lumen-card></main>'
      : ''

  return [
    viteManifest(config, release),
    {
      path: 'tsconfig.json',
      source: json({
        compilerOptions: {
          target: 'ES2022',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          jsx: 'react-jsx',
          strict: true,
          noEmit: true,
          skipLibCheck: true,
          types: ['vite/client'],
          lib: ['ES2022', 'DOM', 'DOM.Iterable']
        },
        include: ['src']
      })
    },
    {
      path: 'index.html',
      source: `<!doctype html>
<html lang="en" ${starterAppearance(config)}>
  <head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>My Lumen app</title><meta name="description" content="A new application built with Lumen UI."></head>
  <body><div id="root">${blank}${templateMarkup}</div>${isReact ? '' : '<footer><lumen-link><a href="https://santi020k.com">Santiago Molina</a></lumen-link></footer>'}<script type="module" src="/src/main.${isReact ? 'tsx' : 'ts'}"></script></body>
</html>
`
    },
    { path: `src/main.${isReact ? 'tsx' : 'ts'}`, source: isReact ? reactEntry(config) : elementsEntry(config) }
  ]
}

export const createWebStarterFiles = (
  config: LumenCreateConfig,
  release: LumenStarterRelease,
  templateMarkup = ''
): LumenRegistryFile[] => [
  ...(config.framework === 'astro' ? astroStarter(config, release) : viteStarter(config, release, templateMarkup)),
  { path: 'src/theme.css', source: themeCss(config) }
]
