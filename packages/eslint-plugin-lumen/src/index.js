import { createRequire } from 'node:module'

import { duplicateStyles, markupRules } from './rules/markup.js'
import { noDeprecatedImports } from './rules/no-deprecated-imports.js'
import { noInternalImports } from './rules/no-internal-imports.js'
import { preferDesignTokens } from './rules/prefer-design-tokens.js'
import { preferPrimitives } from './rules/prefer-primitives.js'

const { name, version } = createRequire(import.meta.url)('../package.json')

const rules = {
  ...markupRules,
  'no-duplicate-styles': duplicateStyles,
  'no-deprecated-imports': noDeprecatedImports,
  'no-internal-imports': noInternalImports,
  'prefer-design-tokens': preferDesignTokens,
  'prefer-primitives': preferPrimitives
}

const recommended = {
  'lumen/no-deprecated-imports': 'warn',
  'lumen/no-duplicate-styles': 'error',
  'lumen/no-internal-imports': 'error',
  'lumen/no-internal-selectors': 'error',
  'lumen/prefer-design-tokens': 'warn',
  'lumen/prefer-primitives': 'warn',
  'lumen/require-accessible-name': 'error'
}
const strict = {
  ...recommended,
  'lumen/prefer-motion-tokens': 'warn',
  'lumen/prefer-semantic-colors': 'warn',
  'lumen/prefer-token-classes': 'warn',
  'lumen/prefer-variants': 'warn'
}
const migration = Object.fromEntries(Object.keys(strict).map(key => [key, 'warn']))
const plugin = { configs: {}, meta: { name, namespace: 'lumen', version }, rules }
for (const [preset, levels] of Object.entries({ recommended, strict, migration })) {
  plugin.configs[preset] = { name: `lumen/${preset}`, rules: levels, plugins: { lumen: plugin } }
}

export default plugin
