import { strToU8, zipSync } from 'fflate'

// Explicit source patterns keep credentials, dependencies, caches, and builds out of the download.
const sources = import.meta.glob<string>(
  [
    '../../../../examples/astro-starter/src/**/*.{astro,ts,css,svg,md}',
    '../../../../examples/astro-starter/{AGENTS.md,CLAUDE.md,.quality-version,.env.example,env.mjs,ci/verify.yml,pawl.config.ts,tilde.toml,quality.yml,site.config.json,site.config.schema.json,setup.mjs,production-check.mjs,audit.mjs,package.json,pnpm-lock.yaml,pnpm-workspace.yaml,astro.config.mjs,tsconfig.json,README.md,LICENSE,.gitignore}'
  ],
  { eager: true, import: 'default', query: '?raw' }
)

export const buildAstroStarterArchive = (): Uint8Array => {
  const prefix = '../../../../examples/astro-starter/'

  const entries = Object.entries(sources)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([path, content]): [string, Uint8Array] => [
      `lumen-astro-starter/${path.slice(prefix.length)}`,
      strToU8(content)
    ])

  return zipSync(Object.fromEntries(entries), { level: 6, mtime: new Date(2026, 0, 1) })
}
