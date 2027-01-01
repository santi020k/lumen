// The Biome companion runs the same tree analysis as ESLint. Grit handles local syntax.
const markup = ['Astro', 'JSX', 'TSX']
const styles = [...markup, 'CSS']
const astro = ['Astro']
const modules = [...markup, 'JS', 'TS']
const definitions = [
  [
    'no-internal-imports',
    'error',
    'grit',
    modules,
    'Use public package exports',
    'Import from the package root instead of dist/'
  ],
  ['no-deprecated-imports', 'warn', 'grit', modules, 'Replace deprecated imports', 'Use Callout instead of Note'],
  [
    'no-duplicate-styles',
    'error',
    'grit',
    [...modules, 'CSS'],
    'Load a Lumen stylesheet once',
    'Remove the repeated styles.css import'
  ],
  [
    'no-internal-selectors',
    'error',
    'grit',
    [...modules, 'CSS'],
    'Use stable styling hooks',
    'Use data-slot instead of .ui-button__icon'
  ],
  [
    'prefer-primitives',
    'warn',
    'grit',
    markup,
    'Prefer an existing control',
    'Use Button for a div with role="button"'
  ],
  ['prefer-design-tokens', 'warn', 'grit', styles, 'Use theme colors and spacing', 'padding: var(--ui-space-lg)'],
  [
    'require-accessible-name',
    'error',
    'grit',
    markup,
    'Name icon-only buttons',
    '<Button aria-label="Save"><Icon /></Button>'
  ],
  ['prefer-token-classes', 'strict', 'grit', markup, 'Avoid arbitrary Tailwind values', 'p-[var(--ui-space-lg)]'],
  ['prefer-semantic-colors', 'strict', 'grit', markup, 'Choose semantic palette roles', 'text-ink'],
  ['prefer-motion-tokens', 'strict', 'grit', styles, 'Use motion tokens', 'transition-duration: var(--ui-duration)'],
  [
    'prefer-variants',
    'strict',
    'grit',
    markup,
    'Use component options for built-in shapes',
    '<Button shape="pill">Save</Button>'
  ],
  [
    'require-cover-image-dimensions',
    'error',
    'tree',
    astro,
    'Supply positive dimensions for URL images',
    '<CoverImage image="/cover.jpg" imageWidth={640} imageHeight={480} />'
  ],
  [
    'no-implicit-secret-embedding',
    'error',
    'tree',
    astro,
    'Avoid accidental embedding in page source',
    'Supply sensitive values on ui:secret-value-request'
  ],
  [
    'valid-tab-values',
    'error',
    'tree',
    markup,
    'Pair static triggers and panels by value',
    'Use value="details" on both parts'
  ],
  [
    'no-duplicate-tab-values',
    'error',
    'tree',
    markup,
    'Give each trigger and panel a unique value within its group',
    'Use details and history for two tabs'
  ],
  [
    'valid-initial-value',
    'error',
    'tree',
    markup,
    'Choose an existing tab for the initial selection',
    'Match initialValue to a TabsTrigger value'
  ],
  [
    'valid-component-composition',
    'warn',
    'tree',
    markup,
    'Keep compound children within their root',
    'Place TabsPanel inside Tabs'
  ],
  [
    'require-dialog-name',
    'warn',
    'tree',
    markup,
    'Give dialogs an accessible name',
    'Set aria-labelledby to the title ID'
  ],
  ['require-field-label', 'warn', 'tree', markup, 'Give fields an associated label', '<label>Email <Input /></label>'],
  [
    'no-tooltip-only-label',
    'warn',
    'tree',
    markup,
    'Name the control independently of its tooltip',
    'Put aria-label on the button'
  ],
  [
    'no-nested-interactive',
    'error',
    'tree',
    markup,
    'Avoid interactive controls inside one another',
    'Make the link and button siblings'
  ],
  ['prefer-loading-prop', 'strict', 'tree', markup, 'Use the button loading state', '<Button loading>Save</Button>'],
  [
    'prefer-layout-primitives',
    'strict',
    'tree',
    markup,
    'Use Lumen layout components for simple arrangements',
    '<Stack gap="md">…</Stack>'
  ],
  ['prefer-typography-tokens', 'strict', 'tree', styles, 'Use the typography scale', 'font-size: var(--ui-text-body)'],
  ['prefer-shadow-tokens', 'strict', 'tree', styles, 'Use theme elevations', 'box-shadow: var(--ui-shadow-sm)'],
  [
    'prefer-responsive-tokens',
    'strict',
    'grit',
    markup,
    'Use named Tailwind breakpoints when the scale matches',
    'md:grid instead of min-[768px]:grid'
  ],
  [
    'no-private-css-variables',
    'error',
    'tree',
    styles,
    'Use public custom properties',
    'Avoid var(--_ui-control-height)'
  ],
  [
    'prefer-logical-properties',
    'strict',
    'tree',
    styles,
    'Support both writing directions',
    'Use margin-inline-start for a leading margin'
  ]
]

export const registry = Object.fromEntries(
  definitions.map(([name, level, engine, frameworks, description, example]) => [
    name,
    {
      name,
      engine,
      frameworks,
      description,
      example,
      levels: {
        recommended: level === 'strict' ? 'off' : level,
        strict: level === 'strict' ? 'warn' : level,
        migration: 'warn'
      }
    }
  ])
)

export const presets = ['recommended', 'strict', 'migration']
export function levelsFor(preset) {
  return Object.fromEntries(
    Object.values(registry)
      .filter(rule => rule.levels[preset] !== 'off')
      .map(rule => [`lumen/${rule.name}`, rule.levels[preset]])
  )
}

export function severity(name, preset) {
  const level = registry[name].levels[preset]
  if (level === 'off') return 0
  return level === 'error' ? 2 : 1
}
