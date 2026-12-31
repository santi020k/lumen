# @santi020k/lumen-biome

A [Biome](https://biomejs.dev) plugin that checks Lumen imports and suggests primitives and
design tokens in JSX. Choose one of three GritQL files for Biome 2.

## Quick start

1. Install the plugin next to Biome.

   ```sh
   pnpm add -D @biomejs/biome @santi020k/lumen-biome
   ```

2. Add the plugin to `biome.json`. Biome reads plugin files by path, relative to the configuration
   file.

   ```json
   {
     "plugins": ["./node_modules/@santi020k/lumen-biome/recommended.grit"]
   }
   ```

3. Run Biome.

   ```sh
   pnpm exec biome lint .
   ```

The package exports the same file as `@santi020k/lumen-biome/recommended.grit`, for tools that
resolve package paths.

## Presets and template checks

Choose one preset. `recommended` includes import, primitive and inline token checks. It also reports
three errors.

- `lumen/require-accessible-name` checks simple icon-only `Button` and `button` elements. Give the
  control visible text, `aria-label` or `aria-labelledby`. Spreads, nested content and custom icon
  markup can hide a name, so this check covers a conservative subset.
- `lumen/no-duplicate-styles` reports repeated side-effect imports of a Lumen stylesheet.
- `lumen/no-internal-selectors` flags direct DOM queries such as
  `document.querySelector('.ui-button__icon')`. Use your own class or a documented data slot.

`strict` adds four warnings. `migration` enables the same rules with every diagnostic at warning level.

| Rule                           | Example                         | Guidance                                                            |
| ------------------------------ | ------------------------------- | ------------------------------------------------------------------- |
| `lumen/prefer-token-classes`   | `p-[16px]`, `hover:bg-[#fff]`   | Use a token such as `p-[var(--ui-space-lg)]` or a semantic utility. |
| `lumen/prefer-semantic-colors` | `text-gray-900`                 | With the Lumen Tailwind theme, consider `text-ink`.                 |
| `lumen/prefer-variants`        | `<Button class="rounded-full">` | Use `shape="pill"` on a Lumen Button.                               |
| `lumen/prefer-motion-tokens`   | `transitionDuration: '120ms'`   | Consider `var(--ui-duration-fast)`.                                 |

Class checks cover static `class`, `className` and `class:list` values, including literal string
arrays. Computed classes stay untouched. The Button check uses the tag name and a single utility.
The inline motion check targets a single declaration. Choose colors by meaning in your theme.

### Astro and CSS

Use `strict.grit` or `migration.grit` in place of `recommended.grit` to change the preset.
The JavaScript matcher sees JSX and TSX. For Astro templates and standalone CSS, run the companion
command included with this package. Pass file paths explicitly. It uses the installed Biome CLI
and requires no Pawl or ESLint installation.

```sh
pnpm exec lumen-biome --preset strict src/pages/index.astro src/app.css
```

The command converts Astro frontmatter and markup to temporary TSX, runs the same Grit checks and
maps findings to original lines. It checks plain CSS style blocks and CSS files for private
selectors, repeated imports, colors, spacing, radii and motion. Embedded scripts and preprocessors
are outside its scope. The command exits with 1 for rule errors and 2 for setup or parsing failures.
Warnings alone exit with 0. The default preset is `recommended`.

Grit checks adjacent duplicate stylesheet imports and can report one matching utility per
attribute. ESLint tracks imports across a file. Use `lumen doctor` for project-wide setup checks.

## Import diagnostics

The plugin checks JavaScript and TypeScript files, including JSX. It reads module paths in static
`import` statements and `export ... from` declarations. Each message starts with the matching
[`@santi020k/eslint-plugin-lumen`](../eslint-plugin-lumen/README.md) rule name.

| Diagnostic                      | Severity | Reports                                                                                |
| ------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| `[lumen/no-internal-imports]`   | error    | Lumen paths through `src`, `dist`, `internal`, `lib`, `build`, `node_modules` or `..`. |
| `[lumen/no-deprecated-imports]` | warn     | Components and stylesheets that Lumen 7.1 deprecated.                                  |

```js
// Error: private build output
import { Button } from '@santi020k/lumen-react/dist/index.js'

// Warning: Note is deprecated; use Callout
import { Note } from '@santi020k/lumen-react'

// Warning: import styles/components/dot-field.css from the same package instead
import '@santi020k/lumen-react/styles/components/particles.css'

// Allowed
import { Button, Callout } from '@santi020k/lumen-react'
import '@santi020k/lumen-react/styles/components/dot-field.css'
```

Lumen 7.1 deprecated `Affix`, `AnimatedPortrait`, `Direction`, `Marker`, `Note` and `Particles`.
They keep working for the rest of Lumen 7. The plugin reports their named imports from the package
entry points that export them, direct Astro modules such as
`@santi020k/lumen-astro/components/Note.astro`, and their stylesheets.

## Prefer Lumen primitives and tokens

The recommended plugin also gives two advisory warnings in JSX and TSX.

- `lumen/prefer-primitives` suggests a component when a generic element such as a `div` or
  `span` has a literal control role. For example, `role="switch"` suggests `Switch`.
  Native buttons, custom components and dynamic roles stay available.
- `lumen/prefer-design-tokens` looks at inline `style` objects and literal style strings.
  It suggests theme colors for hex and numeric color functions, and matching tokens for
  spacing and corner radii on the default scale. Pixel equivalents assume a 16px root.
  Choose the color by its meaning in your theme.

```jsx
// A hand-built button and two literal styles
<div role="button" onClick={save} style={{ color: '#222', padding: 16 }}>Save</div>

// A Lumen primitive with theme-aware styles
<Button onClick={save} style={{ color: 'var(--ui-color-ink)', padding: 'var(--ui-space-lg)' }}>Save</Button>
```

Keep a custom control if its behavior differs. The plugin leaves both design decisions to you.
The Grit patterns skip dynamic values, zero spacing, unrelated objects and external stylesheets.
For a style string with several matches, Biome reports one suggestion at a time.

## Compared with the ESLint plugin

A GritQL plugin can't read `node_modules`, so this plugin uses fixed patterns:

- It reports only paths through the private folders listed above. The ESLint rule also reads the
  installed package's `exports` and reports any other path it doesn't list.
- It doesn't check `import()`, `require()` or CSS `@import`, and it checks deprecated names in
  `import` statements but not in `export { Note } from` re-exports.
- It gives advice in diagnostics without applying edits.

Use the ESLint plugin when you need those checks. Both packages share one deprecation list, so they
report the same components with the same replacements.

## License

MIT
