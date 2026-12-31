import type { ESLint, Linter, Rule } from 'eslint'

declare const plugin: ESLint.Plugin & {
  configs: {
    /** Flat config that registers the plugin as `lumen` and enables its rules. */
    recommended: Linter.Config
    strict: Linter.Config
    migration: Linter.Config
  }
  meta: { name: string; namespace: 'lumen'; version: string }
  rules: {
    'no-duplicate-styles': Rule.RuleModule
    'no-internal-selectors': Rule.RuleModule
    'require-accessible-name': Rule.RuleModule
    'prefer-motion-tokens': Rule.RuleModule
    'prefer-token-classes': Rule.RuleModule
    'prefer-semantic-colors': Rule.RuleModule
    'prefer-variants': Rule.RuleModule
    'no-deprecated-imports': Rule.RuleModule
    'no-internal-imports': Rule.RuleModule
    'prefer-design-tokens': Rule.RuleModule
    'prefer-primitives': Rule.RuleModule
  }
}

export default plugin
