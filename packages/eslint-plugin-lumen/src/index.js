import { createRequire } from 'node:module'

import { noDeprecatedImports } from './rules/no-deprecated-imports.js'
import { noInternalImports } from './rules/no-internal-imports.js'

const { name, version } = createRequire(import.meta.url)('../package.json')

const rules = {
  'no-deprecated-imports': noDeprecatedImports,
  'no-internal-imports': noInternalImports
}

/** @type {import('eslint').ESLint.Plugin & { configs: { recommended: import('eslint').Linter.Config } }} */
const plugin = {
  configs: {
    recommended: {
      name: 'lumen/recommended',
      rules: {
        'lumen/no-deprecated-imports': 'warn',
        'lumen/no-internal-imports': 'error'
      }
    }
  },
  meta: { name, namespace: 'lumen', version },
  rules
}

// The flat config refers to the plugin object itself, so it is attached after the object exists.
plugin.configs.recommended.plugins = { lumen: plugin }

export default plugin
