import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { after, describe, it } from 'node:test'

import { RuleTester } from 'eslint'

import { noInternalImports } from './rules/no-internal-imports.js'

RuleTester.describe = describe
RuleTester.it = it
RuleTester.itOnly = it.only

const app = mkdtempSync(join(tmpdir(), 'lumen-internal-imports-'))

after(() => rmSync(app, { force: true, recursive: true }))

const install = (name, exports) => {
  const directory = join(app, 'node_modules', ...name.split('/'))

  mkdirSync(directory, { recursive: true })
  writeFileSync(join(directory, 'package.json'), JSON.stringify({ exports, name }))
}

install('@santi020k/lumen-react', {
  '.': { import: './dist/index.js', types: './dist/index.d.ts' },
  './icons': { import: './dist/icons.js', types: './dist/icons.d.ts' },
  './package.json': './package.json',
  './styles/*': './styles/*',
  './styles/components/*.css': './styles/components/*.css',
  './styles/private/*': null
})
install('@santi020k/lumen-astro', {
  '.': { import: './index.ts', types: './index.ts' },
  './components/*': './components/*.astro',
  './runtime': './runtime/UIPrimitives.astro'
})

mkdirSync(join(app, 'src'), { recursive: true })

const filename = join(app, 'src', 'page.js')
const privatePath = (source, name) => ({ data: { name, source }, messageId: 'privatePath' })

new RuleTester().run('no-internal-imports', noInternalImports, {
  invalid: [
    {
      code: "import { Button } from '@santi020k/lumen-react/dist/index.js'",
      errors: [
        {
          ...privatePath('@santi020k/lumen-react/dist/index.js', '@santi020k/lumen-react'),
          suggestions: [
            {
              data: { replacement: '@santi020k/lumen-react' },
              messageId: 'usePublicEntry',
              output: "import { Button } from '@santi020k/lumen-react'"
            }
          ]
        }
      ],
      filename
    },
    {
      code: 'export { Menu } from "@santi020k/lumen-react/dist/icons.js"',
      errors: [
        {
          ...privatePath('@santi020k/lumen-react/dist/icons.js', '@santi020k/lumen-react'),
          suggestions: [
            {
              data: { replacement: '@santi020k/lumen-react/icons' },
              messageId: 'usePublicEntry',
              output: 'export { Menu } from "@santi020k/lumen-react/icons"'
            }
          ]
        }
      ],
      filename
    },
    {
      code: 'const icons = import(`@santi020k/lumen-react/src/icons.ts`)',
      errors: [
        {
          ...privatePath('@santi020k/lumen-react/src/icons.ts', '@santi020k/lumen-react'),
          suggestions: [
            {
              data: { replacement: '@santi020k/lumen-react/icons' },
              messageId: 'usePublicEntry',
              output: 'const icons = import(`@santi020k/lumen-react/icons`)'
            }
          ]
        }
      ],
      filename
    },
    {
      code: "export * from '@santi020k/lumen-react/src/components.tsx'",
      errors: [
        { ...privatePath('@santi020k/lumen-react/src/components.tsx', '@santi020k/lumen-react'), suggestions: [] }
      ],
      filename
    },
    {
      code: "import '@santi020k/lumen-react/styles/private/theme.css'",
      errors: [
        { ...privatePath('@santi020k/lumen-react/styles/private/theme.css', '@santi020k/lumen-react'), suggestions: [] }
      ],
      filename
    },
    {
      code: "const table = require('@santi020k/lumen-react/components/data-table')",
      errors: [
        { ...privatePath('@santi020k/lumen-react/components/data-table', '@santi020k/lumen-react'), suggestions: [] }
      ],
      filename
    },
    {
      code: "import Runtime from '@santi020k/lumen-astro/runtime/UIPrimitives.astro'",
      errors: [
        {
          ...privatePath('@santi020k/lumen-astro/runtime/UIPrimitives.astro', '@santi020k/lumen-astro'),
          suggestions: []
        }
      ],
      filename
    },
    {
      // Not installed here, so only paths through implementation folders are reported.
      code: "import { tokens } from '@santi020k/lumen-core/dist/tokens.js'",
      errors: [{ ...privatePath('@santi020k/lumen-core/dist/tokens.js', '@santi020k/lumen-core'), suggestions: [] }],
      filename
    }
  ],
  valid: [
    { code: "import { Button } from '@santi020k/lumen-react'", filename },
    { code: "import { Menu } from '@santi020k/lumen-react/icons'", filename },
    { code: "import '@santi020k/lumen-react/styles/components/button.css'", filename },
    { code: "import href from '@santi020k/lumen-react/styles/components/button.css?url'", filename },
    { code: "import manifest from '@santi020k/lumen-react/package.json' with { type: 'json' }", filename },
    { code: "import Card from '@santi020k/lumen-astro/components/Card'", filename },
    { code: "import Runtime from '@santi020k/lumen-astro/runtime'", filename },
    { code: "import { tokens } from '@santi020k/lumen-core/tokens'", filename },
    { code: "import local from './dist/local.js'", filename },
    { code: "import other from 'other/dist/index.js'", filename },
    { code: "import look from '@santi020k/lumens/dist/index.js'", filename },
    { code: `const lazy = name => import(\`@santi020k/lumen-react/dist/\${name}.js\`)`, filename },
    { code: 'const lazy = name => require(name)', filename }
  ]
})
