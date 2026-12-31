import { mkdir, readdir, readFile, rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'

export interface ExampleRoute {
  /** The page's URL path. */
  pattern: string
  /** The page component, relative to src. */
  page: string
  /** String props for the page component. */
  props: Readonly<Record<string, string>>
  /** The live examples the page renders, relative to src/examples and without `.astro`. */
  examples: readonly string[]
  widgets?: readonly string[]
}

const propName = /^[a-z][A-Za-z]*$/u

const importPath = (directory: string, file: string) => {
  const relative = path.relative(directory, file).split(path.sep).join('/')

  return JSON.stringify(relative.startsWith('.') ? relative : `./${relative}`)
}

/** Write the Astro source of a route that imports its page component and only its own examples. */
export const renderExampleRoute = (
  route: ExampleRoute,
  routeFile: string,
  sourceRoot: string,
  examplesRoot = path.join(sourceRoot, 'examples')
): string => {
  const directory = path.dirname(routeFile)
  const props = Object.entries(route.props).map(([name, value]) => {
    if (!propName.test(name)) throw new Error(`Invalid example route prop "${name}"`)

    return ` ${name}={${JSON.stringify(value)}}`
  })

  const widgets = route.widgets ?? []
  const imports = widgets.map(name => {
    if (!/^[A-Z][A-Za-z]*$/u.test(name)) throw new Error(`Invalid widget "${name}"`)
    props.push(` ${name}={${name}}`)

    return `import ${name} from ${importPath(directory, path.join(sourceRoot, 'components', `${name}.astro`))}`
  })

  return [
    '---',
    ...imports,
    `import Page from ${importPath(directory, path.join(sourceRoot, route.page))}`,
    ...route.examples.map(
      (example, index) =>
        `import Example${index} from ${importPath(directory, path.join(examplesRoot, `${example}.astro`))}`
    ),
    '',
    'const examples = {',
    route.examples.map((example, index) => `  ${JSON.stringify(example)}: Example${index}`).join(',\n'),
    '}',
    '---',
    `<Page${props.join('')} examples={examples} />`,
    ''
  ].join('\n')
}

// Another Astro process may read the routes while this one writes them, so a route is replaced whole.
const writeIfChanged = async (file: string, content: string) => {
  const current = await readFile(file, 'utf8').catch(() => undefined)

  if (current === content) return

  await mkdir(path.dirname(file), { recursive: true })

  const temporary = `${file}.${process.pid}.tmp`

  await writeFile(temporary, content)

  await rename(temporary, file)
}

const removeStaleRoutes = async (directory: string, keep: ReadonlySet<string>) => {
  const entries = await readdir(directory, { recursive: true, withFileTypes: true }).catch(() => [])

  await Promise.all(
    entries
      .map(entry => path.join(entry.parentPath, entry.name))
      .filter(file => file.endsWith('.astro') && !keep.has(file))
      .map(file => rm(file, { force: true }))
  )
}

/** Write each route under `outputRoot`, remove routes that no longer exist, and return the entrypoints. */
export const writeExampleRoutes = async (
  routes: readonly ExampleRoute[],
  outputRoot: string,
  sourceRoot: string,
  examplesRoot?: string
): Promise<{ pattern: string; entrypoint: string }[]> => {
  const files = routes.map(route => ({ route, entrypoint: path.join(outputRoot, `${route.pattern.slice(1)}.astro`) }))

  await removeStaleRoutes(outputRoot, new Set(files.map(({ entrypoint }) => entrypoint)))

  for (const { entrypoint, route } of files)
    await writeIfChanged(entrypoint, renderExampleRoute(route, entrypoint, sourceRoot, examplesRoot))

  return files.map(({ entrypoint, route }) => ({ pattern: route.pattern, entrypoint }))
}
