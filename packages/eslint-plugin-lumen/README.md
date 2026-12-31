# @santi020k/eslint-plugin-lumen

ESLint rules for apps that use Lumen UI. They keep imports on the entry points that Lumen packages
publish and point deprecated components and stylesheets to their replacements. The plugin works on
its own, with flat config and ESLint 9 or newer. It has no runtime dependencies.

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

The recommended config registers the plugin as `lumen` and turns on both rules:

| Rule                          | Severity | Reports                                                      |
| ----------------------------- | -------- | ------------------------------------------------------------ |
| `lumen/no-internal-imports`   | error    | Lumen paths that the package's `exports` field doesn't list. |
| `lumen/no-deprecated-imports` | warn     | Components and stylesheets that Lumen 7.1 deprecated.        |

To lint TypeScript, add a parser such as `typescript-eslint` as usual. Both rules only read import
paths and import names, so they work with any parser that produces ESTree.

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
      'lumen/no-internal-imports': 'error'
    }
  }
]
```

## What the rules check

Both rules read module paths written as plain strings: `import` and `export ... from`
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

## Biome

[`@santi020k/lumen-biome`](../lumen-biome/README.md) reports the same paths and replacements as a
Biome GritQL plugin.

## License

MIT
