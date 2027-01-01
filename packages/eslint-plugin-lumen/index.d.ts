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
    'no-deprecated-imports': Rule.RuleModule
    'no-duplicate-styles': Rule.RuleModule
    'no-duplicate-tab-values': Rule.RuleModule
    'no-implicit-secret-embedding': Rule.RuleModule
    'no-internal-imports': Rule.RuleModule
    'no-internal-selectors': Rule.RuleModule
    'no-nested-interactive': Rule.RuleModule
    'no-private-css-variables': Rule.RuleModule
    'no-tooltip-only-label': Rule.RuleModule
    'prefer-design-tokens': Rule.RuleModule
    'prefer-layout-primitives': Rule.RuleModule
    'prefer-loading-prop': Rule.RuleModule
    'prefer-logical-properties': Rule.RuleModule
    'prefer-motion-tokens': Rule.RuleModule
    'prefer-primitives': Rule.RuleModule
    'prefer-responsive-tokens': Rule.RuleModule
    'prefer-semantic-colors': Rule.RuleModule
    'prefer-shadow-tokens': Rule.RuleModule
    'prefer-token-classes': Rule.RuleModule
    'prefer-typography-tokens': Rule.RuleModule
    'prefer-variants': Rule.RuleModule
    'require-accessible-name': Rule.RuleModule
    'require-cover-image-dimensions': Rule.RuleModule
    'require-dialog-name': Rule.RuleModule
    'require-field-label': Rule.RuleModule
    'valid-component-composition': Rule.RuleModule
    'valid-initial-value': Rule.RuleModule
    'valid-tab-values': Rule.RuleModule
  }
}

export default plugin
