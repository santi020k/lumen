# @santi020k/eslint-plugin-lumen

ESLint rules for apps that use Lumen UI. They keep imports on the entry points that Lumen packages
publish, point deprecated components and stylesheets to their replacements, and point hand-rolled
controls and hardcoded styles to Lumen primitives and tokens. The plugin works on its own, with flat
config and ESLint 9 or newer.

See the [complete rule reference](./RULES.md) for preset levels, supported sources and examples.
The same data is available as the named export `registry` from `@santi020k/eslint-plugin-lumen/registry`.

## Component contracts

Use positive numeric `imageWidth` and `imageHeight` for a URL passed to Astro's `CoverImage`.
Imported image metadata supplies its own dimensions. For Astro's `SecretValue`, passing a value
writes it into the HTML. Use `ui:secret-value-request` to supply sensitive data on demand.
Reserve `embedValue` for content you intend to make public. React accepts a supplied value and
supports `loadValue` for deferred loading.

Give each tab trigger a matching panel within the same `Tabs`. Match the initial selection
to a trigger using `initialValue` in Astro or `defaultValue` in React. Static analysis cannot
validate arbitrary computed children. The accessibility checks cover common dialog, field,
tooltip and nested control mistakes. Check the accessible names and keyboard behavior in the
rendered page too.

Strict mode adds suggestions for loading states, layouts, typography, shadows, responsive
variants and logical properties. Verify the writing direction and theme scale before replacing
a physical offset or breakpoint. Pixel examples assume a 16px root.

## Quick start

1. Install the plugin next to ESLint.

   ```sh
   pnpm add -D eslint @santi020k/eslint-plugin-lumen
   ```

2. Add the recommended config to `eslint.config.js`.

   ```js
   import lumen from '@santi020k/eslint-plugin-lumen'

   export default [lumen.configs.recommended]
   ```

3. Run ESLint.

   ```sh
   pnpm exec eslint .
   ```

The recommended config registers the plugin as `lumen` and includes the following rules.

| Rule                          | Severity | Reports                                                        |
| ----------------------------- | -------- | -------------------------------------------------------------- |
| `lumen/no-internal-imports`   | error    | Lumen paths that the package's `exports` field doesn't list.   |
| `lumen/no-deprecated-imports` | warn     | Components and stylesheets that Lumen 7.1 deprecated.          |
| `lumen/prefer-primitives`     | warn     | Generic JSX elements that rebuild a Lumen control with a role. |
| `lumen/prefer-design-tokens`  | warn     | Hardcoded colors, spacing and radii in JSX `style` attributes. |

To lint TypeScript, add a parser such as `typescript-eslint` as usual. The import rules only read
import paths and import names, so they work with any parser that produces ESTree. The `prefer-`
rules read JSX, so `.jsx` and `.tsx` files need a parser with JSX enabled, for example
`languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } }`.

### Choose the rules yourself

Register the plugin under the `lumen` namespace and set each rule:

```js
import lumen from '@santi020k/eslint-plugin-lumen'

export default [
  {
    files: ['src/**/*.{js,jsx,ts,tsx}'],
    plugins: { lumen },
    rules: {
      'lumen/no-deprecated-imports': 'error',
      'lumen/no-internal-imports': 'error',
      'lumen/prefer-design-tokens': 'warn',
      'lumen/prefer-primitives': 'warn'
    }
  }
]
```

## Presets and template checks

Choose one preset. `recommended` includes import, primitive and inline token checks. It also reports
errors such as these.

- `lumen/require-accessible-name` checks simple icon-only `Button` and `button` elements. Give the
  control visible text, `aria-label` or `aria-labelledby`. Spreads, nested content and custom icon
  markup can hide a name, so this check covers a conservative subset.
- `lumen/no-duplicate-styles` reports repeated side-effect imports of a Lumen stylesheet.
- `lumen/no-internal-selectors` flags direct DOM queries such as
  `document.querySelector('.ui-button__icon')`. Use your own class or a documented data slot.

`strict` adds design warnings. `migration` enables the same rules with every diagnostic at warning level.

| Rule                           | Example                         | Guidance                                                            |
| ------------------------------ | ------------------------------- | ------------------------------------------------------------------- |
| `lumen/prefer-token-classes`   | `p-[16px]`, `hover:bg-[#fff]`   | Use a token such as `p-[var(--ui-space-lg)]` or a semantic utility. |
| `lumen/prefer-semantic-colors` | `text-gray-900`                 | With the Lumen Tailwind theme, consider `text-ink`.                 |
| `lumen/prefer-variants`        | `<Button class="rounded-full">` | Use `shape="pill"` on a Lumen Button.                               |
| `lumen/prefer-motion-tokens`   | `transitionDuration: '120ms'`   | Consider `var(--ui-duration-fast)`.                                 |

Class checks cover static `class`, `className` and `class:list` values, including literal string
arrays. Computed classes stay untouched. The Button check uses the tag name and a single utility.
The inline motion check targets a single declaration. Choose colors by meaning in your theme.

### Checking templates and CSS

Install `astro-eslint-parser` and add a parser entry for templates. For TypeScript frontmatter,
install `typescript-eslint` too and set `parserOptions: { parser: tseslint.parser }` inside
`languageOptions` after importing `tseslint` from `typescript-eslint`.

```js
import * as astro from 'astro-eslint-parser'
import lumen from '@santi020k/eslint-plugin-lumen'
import * as css from '@santi020k/eslint-plugin-lumen/css'

export default [lumen.configs.strict, { files: ['**/*.astro'], languageOptions: { parser: astro } }, css.strict]
```

The optional CSS processor checks standalone CSS for private selectors, repeated Lumen imports,
colors, spacing, radii and motion. Choose one processor for these files. If you already use
another CSS processor, keep the checks separate.

ESLint can remove repeated plain stylesheet imports with `--fix`. It preserves imports containing
comments. Choosing a component, label or semantic color remains a manual decision.

## What the rules check

The two import rules read module paths written as plain strings: `import` and `export ... from`
declarations, `import()` and `require()` with a string argument, and TypeScript's
`import x = require()`. A path built at runtime, such as ``import(`./${name}.js`)``, is skipped.

### `lumen/no-internal-imports`

Lumen packages publish their entry points in the `exports` field of `package.json`. Any other path
is private, and a release can move or remove it.

```js
// Reported
import { Button } from '@santi020k/lumen-react/dist/index.js'
import Runtime from '@santi020k/lumen-astro/runtime/UIPrimitives.astro'

// Allowed
import { Button } from '@santi020k/lumen-react'
import { Menu } from '@santi020k/lumen-react/icons'
import '@santi020k/lumen-react/styles/components/button.css'
import Runtime from '@santi020k/lumen-astro/runtime'
```

The rule finds the installed package the way Node does, from the linted file up through each
`node_modules` folder, and checks the path against that version's `exports`. Exact keys, `*`
patterns and `null` exclusions follow Node's rules. Bundler queries such as `?url` are ignored.

When the package isn't installed, the rule reports only paths through `src`, `dist`, `internal`,
`lib`, `build`, `node_modules` or `..`, which no Lumen package exports.

When a private path has an obvious public entry point, the error offers it as a suggestion: your
editor can replace `@santi020k/lumen-react/dist/icons.js` with `@santi020k/lumen-react/icons`.

### `lumen/no-deprecated-imports`

Lumen 7.1 deprecated `Affix`, `AnimatedPortrait`, `Direction`, `Marker`, `Note` and `Particles`.
They keep working for the rest of Lumen 7. The rule reports:

- Named imports and re-exports of the component, its `Props` type or its `Lumen…Element` class
  from the package entry points that export them. Aliases count: `import { Note as Aside }` is
  reported, `import { Callout as Note }` isn't.
- Direct Astro modules such as `@santi020k/lumen-astro/components/Note.astro`.
- The component's stylesheet, such as `@santi020k/lumen-react/styles/components/note.css`.

Each message names the replacement:

```text
Note from @santi020k/lumen-react is deprecated since Lumen 7.1 and keeps working for the rest of
Lumen 7. Use Callout, which takes the same label in Astro and React.
```

For `particles.css`, the warning offers a suggestion that imports `dot-field.css` from the same
package. It isn't an automatic fix, because `DotField` also needs the component change described in
the message.

Imports with the same names from other libraries, such as `Marker` from `react-map-gl`, and local
files are not reported.

### `lumen/prefer-primitives`

A `div` or `span` with `role="button"` needs its own keyboard handling, focus styles and ARIA
state. Lumen's primitives already ship them. The rule reports `article`, `div`, `li`, `p`,
`section` and `span` elements whose `role` is written as a static string and names one of these
roles:

| Role          | Use           | Role          | Use          |
| ------------- | ------------- | ------------- | ------------ |
| `alertdialog` | `AlertDialog` | `progressbar` | `Progress`   |
| `button`      | `Button`      | `radiogroup`  | `RadioGroup` |
| `checkbox`    | `Checkbox`    | `slider`      | `Slider`     |
| `dialog`      | `Dialog`      | `switch`      | `Switch`     |
| `link`        | `Link`        | `tablist`     | `Tabs`       |
| `meter`       | `Meter`       | `tooltip`     | `Tooltip`    |

```jsx
// Reported
<div role="button" onClick={save}>Save</div>
<span role="switch" aria-checked={on} />

// Allowed
<button type="button">Save</button>
<input type="checkbox" role="switch" />
<Card role="dialog" />
<div role={role} />
```

Native interactive elements, such as `button`, `a` and `input`, components and roles computed at
runtime are not reported. When `role` lists fallbacks, the first one counts. The warning has no
fix, because the primitive's props differ from the element's.

### `lumen/prefer-design-tokens`

The rule reads JSX `style` attributes written as an object literal (`style={{ ... }}`) or a static
string (`style="..."`, as in Astro, Solid and Preact). It reports:

- Colors written by hand, a hex color or an `rgb()`, `hsl()`, `hwb()`, `lab()`, `lch()`, `oklab()`
  or `oklch()` call, on color properties such as `color`, `background`, `border` or `fill`. Use a
  shared color token instead, written `hsl(var(--surface))` or `var(--ui-color-surface)`: `canvas`,
  `surface`, `surface-muted`, `surface-strong`, `line`, `ink`, `ink-soft`, `ink-muted`, `brand`,
  `brand-solid`, `brand-soft`, `on-brand`, `accent`, `success`, `warning`, `danger` and `on-danger`.
- Lengths on `padding`, `margin` and `gap` properties that match a default spacing token, from
  `0.25rem` or `4px` (`--ui-space-xs`) to `6rem` or `96px` (`--ui-space-5xl`).
- Lengths on `border-radius` properties that match a default radius token: `0.375rem` or `6px`
  (`--ui-radius-sm`), `0.625rem` or `10px` (`--ui-radius`) and `0.75rem` or `12px` (`--ui-radius-lg`).

```jsx
// Reported
<div style={{ padding: '1rem', color: '#333' }} />
<div style={{ gap: 8, borderRadius: '6px' }} />
<div style="padding: 8px 12px; border: 1px solid #e5e7eb" />

// Allowed
<div style={{ padding: 'var(--ui-space-lg)', color: 'hsl(var(--ink))' }} />
<div style={{ padding: 0, margin: '0 auto', gap: '10px' }} />
<div style={{ padding: size, '--accent': '#f00' }} />
```

A spacing or radius warning offers a suggestion that swaps in the token, such as
`padding: 'var(--ui-space-sm) var(--ui-space-md)'`. It isn't an automatic fix, because the token
follows the active preset while the literal doesn't. A shorthand is reported only when every part
is a token length, `0` or `auto`. React reads a bare positive number as pixels, so `gap: 8` counts
as `8px`.

The rule skips values with `var()` or `url()`, named colors such as `red` and `white`, negative
lengths, `calc()`, `!important`, custom properties, computed keys, spreads and any value held in a
variable or built at runtime. For colors, the warning names a possible token. Choose the role that fits
your design. The rule offers no automatic color replacement.

## Biome

[`@santi020k/lumen-biome`](../lumen-biome/README.md) reports the same paths and replacements as a
Biome GritQL plugin.

## License

MIT
