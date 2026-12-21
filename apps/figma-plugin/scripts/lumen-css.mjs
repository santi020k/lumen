import { readFile } from 'node:fs/promises'

// esbuild warns on a line break immediately inside @scope's opening parenthesis.
// Join just that line in Lumen's generated CSS, including the retained v6 adapters.
export const lumenCss = {
  name: 'lumen-css',
  setup(build) {
    // esbuild passes this filter to Go's regexp engine, which has no JavaScript Unicode flag.
    build.onLoad({ filter: /[/\\](?:lumen-core|core)[/\\]styles[/\\].*\.css$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8')

      return { contents: source.replaceAll(/@scope \(\r?\n[ \t]*/gu, '@scope ('), loader: 'css' }
    })
  }
}
