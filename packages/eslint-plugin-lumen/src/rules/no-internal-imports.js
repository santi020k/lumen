import { moduleSourceVisitors, quoteLike } from '../module-sources.js'
import {
  findPackageExports,
  hasInternalSegment,
  isExportedSubpath,
  lintDirectory,
  parseLumenSpecifier,
  suggestSubpath
} from '../package-exports.js'

/** @param {string} name @param {string} subpath */
const joinSpecifier = (name, subpath) => (subpath === '.' ? name : `${name}${subpath.slice(1)}`)

/** @type {import('eslint').Rule.RuleModule} */
export const noInternalImports = {
  create(context) {
    const directory = lintDirectory(context)

    return moduleSourceVisitors((source, value) => {
      const parsed = parseLumenSpecifier(value)

      if (!parsed) return

      const { name, subpath } = parsed
      const installed = findPackageExports(name, directory)

      // With the installed manifest, every path outside its exports is private. Without it, only paths through
      // implementation folders are known to be.
      const isPrivate = installed ? !isExportedSubpath(installed.exports, subpath) : hasInternalSegment(subpath)

      if (!isPrivate) return

      const suggestion = installed ? suggestSubpath(installed.exports, subpath) : undefined
      const replacement = suggestion === undefined ? undefined : joinSpecifier(name, suggestion)

      context.report({
        data: { name, source: value },
        messageId: 'privatePath',
        node: source,
        suggest:
          replacement === undefined
            ? []
            : [
                {
                  data: { replacement },
                  fix: fixer => fixer.replaceText(source, quoteLike(context.sourceCode.getText(source), replacement)),
                  messageId: 'usePublicEntry'
                }
              ]
      })
    })
  },
  meta: {
    docs: {
      description: 'Disallow imports of Lumen files that the package does not export.',
      recommended: true,
      url: 'https://github.com/santi020k/lumen/tree/main/packages/eslint-plugin-lumen#lumenno-internal-imports'
    },
    hasSuggestions: true,
    messages: {
      privatePath:
        "'{{source}}' is not a public entry point of {{name}}, so it can break or disappear in any release. Import from the package root or a subpath listed in the exports field of its package.json.",
      usePublicEntry: "Import '{{replacement}}' instead."
    },
    schema: [],
    type: 'problem'
  }
}
