import type { ESLint, Linter, Rule } from 'eslint'

declare const plugin: ESLint.Plugin & {
  configs: {
    /** Flat config that registers the plugin as `lumen` and enables its rules. */
    recommended: Linter.Config
  }
  meta: { name: string; namespace: 'lumen'; version: string }
  rules: {
    'no-deprecated-imports': Rule.RuleModule
    'no-internal-imports': Rule.RuleModule
    'prefer-design-tokens': Rule.RuleModule
    'prefer-primitives': Rule.RuleModule
  }
}

export default plugin
