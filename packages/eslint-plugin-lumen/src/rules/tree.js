import { contracts } from '../contracts.js'
import { registry } from '../registry.js'

// ESLint creates a listener for each enabled rule. Traverse each source once, even in strict mode.
const cache = new WeakMap()
function findings(program) {
  if (!cache.has(program)) {
    const byRule = new Map()
    const report = (node, name, message) => {
      if (!byRule.has(name)) byRule.set(name, [])
      byRule.get(name).push({ node, message })
    }
    contracts(program, report)
    cache.set(program, byRule)
  }
  return cache.get(program)
}

function rule({ name, description, levels }) {
  return {
    meta: { type: levels.strict === 'error' ? 'problem' : 'suggestion', docs: { description }, schema: [] },
    create(context) {
      return {
        Program(program) {
          for (const finding of findings(program).get(name) ?? []) context.report(finding)
        }
      }
    }
  }
}
export const treeRules = Object.fromEntries(
  Object.values(registry)
    .filter(item => item.engine === 'tree')
    .map(item => [item.name, rule(item)])
)
