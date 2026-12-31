import { createRequire } from 'node:module'

import { levelsFor, presets } from './registry.js'
import { duplicateStyles, markupRules } from './rules/markup.js'
import { noDeprecatedImports } from './rules/no-deprecated-imports.js'
import { noInternalImports } from './rules/no-internal-imports.js'
import { preferDesignTokens } from './rules/prefer-design-tokens.js'
import { preferPrimitives } from './rules/prefer-primitives.js'
import { treeRules } from './rules/tree.js'

const { name, version } = createRequire(import.meta.url)('../package.json')

const rules = {
  ...markupRules,
  ...treeRules,
  'no-duplicate-styles': duplicateStyles,
  'no-deprecated-imports': noDeprecatedImports,
  'no-internal-imports': noInternalImports,
  'prefer-design-tokens': preferDesignTokens,
  'prefer-primitives': preferPrimitives
}

const plugin = { configs: {}, meta: { name, namespace: 'lumen', version }, rules }
for (const preset of presets) {
  plugin.configs[preset] = { name: `lumen/${preset}`, rules: levelsFor(preset), plugins: { lumen: plugin } }
}

export default plugin
