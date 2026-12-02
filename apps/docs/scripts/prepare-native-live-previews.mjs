import { cp, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Link } from '@santi020k/lumen-react/components/link'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

import { getNativeComponentsForPlatform } from '../src/data/native-components.ts'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
const docsRoot = resolve(scriptDirectory, '..')
const sourceRoot = resolve(docsRoot, '..', 'playground-react-native', 'dist')
const targetRoot = resolve(docsRoot, 'public', 'native-previews', 'react-native-live')
const publicPath = '/native-previews/react-native-live'
const sourceIndex = resolve(sourceRoot, 'index.html')
let indexHtml

try {
  indexHtml = await readFile(sourceIndex, 'utf8')
} catch (error) {
  throw new Error(
    'The React Native web playground must be built before the docs. ' +
      'Run `pnpm --filter @santi020k/lumen-playground-react-native run build`.',
    { cause: error }
  )
}

await rm(targetRoot, { force: true, recursive: true })

await mkdir(targetRoot, { recursive: true })

await cp(sourceRoot, targetRoot, { recursive: true })

// Metro asset modules, such as the bundled theme fonts, export root-relative "/assets/" URLs.
// The export is served below the docs root, so rebase them next to the copied assets.
const bundleDirectory = resolve(targetRoot, '_expo', 'static', 'js', 'web')

for (const entry of await readdir(bundleDirectory, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.js')) continue

  const bundlePath = join(bundleDirectory, entry.name)
  const bundle = await readFile(bundlePath, 'utf8')
  const rebased = bundle.replaceAll('"/assets/', `"${publicPath}/assets/`)

  if (rebased !== bundle) await writeFile(bundlePath, rebased)
}

const linkStylesheet = import.meta.resolve('@santi020k/lumen-core/styles/components/link.css')

// Preserve the published stylesheet's relative import in the standalone export.
await cp(fileURLToPath(linkStylesheet), resolve(targetRoot, 'lumen/styles/components/link.css'))

await cp(
  fileURLToPath(new URL('../parts/link.css', linkStylesheet)),
  resolve(targetRoot, 'lumen/styles/parts/link.css')
)

const docsLink = renderToStaticMarkup(
  createElement(
    Link,
    {
      className: 'preview-docs-link',
      href: '/docs/react-native/playground',
      variant: 'inherit'
    },
    'Read the React Native preview documentation'
  )
)

const docsByComponent = JSON.stringify(
  Object.fromEntries(
    getNativeComponentsForPlatform('react-native').map(component => [
      component.name.toLowerCase(),
      `/docs/react-native/components/${component.slug}`
    ])
  )
).replaceAll('<', '\\u003c')

const embeddedIndex = indexHtml
  .replace(
    '</title>',
    `</title>\n    <meta name="description" content="Interactive Lumen React Native component preview." />\n    <meta name="robots" content="noindex, nofollow" />\n    <link rel="stylesheet" href="${publicPath}/lumen/styles/components/link.css" />`
  )
  .replace(
    '<body>',
    `<body>
    <h1 hidden>Lumen React Native component preview</h1>
    <aside id="preview-docs-banner" aria-label="React Native preview documentation" hidden>
      ${docsLink}
    </aside>
    <style>
      body[data-standalone-preview] { display: flex; flex-direction: column; }
      body[data-standalone-preview] #root { height: auto; min-height: 0; }
      #preview-docs-banner { padding: 0.75rem 1rem; font: 1rem/1.5 Inter, "Lumen Inter", ui-sans-serif, system-ui, sans-serif; background: Canvas; color: CanvasText; }
      .preview-docs-link { display: inline-block; padding-block: 0.25rem; }
    </style>
    <script>
      if (window.self === window.top) {
        const docsByComponent = new Map(Object.entries(${docsByComponent}));
        const component = new URLSearchParams(window.location.search).get('component')?.trim().toLowerCase();
        const banner = document.getElementById('preview-docs-banner');
        const docsLink = banner.querySelector('a');
        const componentDocs = docsByComponent.get(component);
        if (componentDocs) docsLink.href = componentDocs;
        document.body.dataset.standalonePreview = '';
        banner.hidden = false;
      }
    </script>`
  )
  .replaceAll('href="/favicon.ico"', `href="${publicPath}/favicon.ico"`)
  .replaceAll('src="/_expo/', `src="${publicPath}/_expo/`)

await writeFile(resolve(targetRoot, 'index.html'), embeddedIndex)
