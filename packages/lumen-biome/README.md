# @santi020k/lumen-biome

A [Biome](https://biomejs.dev) linter plugin for apps that use Lumen UI. It reports imports of
private Lumen files and of components and stylesheets that Lumen deprecated, and names each
replacement. The package holds one GritQL file and works with Biome 2 on its own.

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

## What it reports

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

## Compared with the ESLint plugin

A GritQL plugin can't read `node_modules`, so this plugin uses fixed patterns:

- It reports only paths through the private folders listed above. The ESLint rule also reads the
  installed package's `exports` and reports any other path it doesn't list.
- It doesn't check `import()`, `require()` or CSS `@import`, and it checks deprecated names in
  `import` statements but not in `export { Note } from` re-exports.
- It has no suggestions or fixes.

Use the ESLint plugin when you need those checks. Both packages share one deprecation list, so they
report the same components with the same replacements.

## License

MIT
