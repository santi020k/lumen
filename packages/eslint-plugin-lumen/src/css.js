import postcss from 'postcss'
import selectorParser from 'postcss-selector-parser'

import { design } from './design.js'
import { inspect } from './inspect.js'
import { severity } from './registry.js'
import { publicSlots } from './slots.js'

const slots = new Set(publicSlots)

export function cssFindings(source, preset) {
  const results = []
  const report = (node, rule, message) => {
    const { line, column } = node.source.start
    const level = severity(rule, preset)
    if (level) results.push({ line, column, message, ruleId: `lumen/${rule}`, severity: level })
  }
  const root = postcss.parse(source, { from: undefined })
  const imports = new Set()
  root.walkAtRules('import', node => {
    const match = /^["'](@santi020k\/lumen(?:-astro|-elements|-react|-core)?\/[^"']+\.css)["']$/u.exec(node.params)
    if (!match || node.parent !== root) return
    if (imports.has(match[1])) report(node, 'no-duplicate-styles', `Import ${match[1]} only once.`)
    imports.add(match[1])
  })
  root.walkRules(node => {
    selectorParser(selectors => {
      selectors.walkClasses(part => {
        if (part.value.startsWith('ui-') && !slots.has(part.value.slice(3))) {
          report(
            node,
            'no-internal-selectors',
            `Replace .${part.value} with your own class or a documented data-slot selector.`
          )
        }
      })
    }).processSync(node.selector)
  })
  root.walkDecls(node => {
    const prop = node.prop.toLowerCase()
    const value = node.value
    design(prop, value, (name, message) => report(node, name, message))
    const finding = inspect(prop, value)
    if (finding) {
      const token = finding.replacement ?? `var(${finding.token}) or another semantic color`
      report(node, 'prefer-design-tokens', `For ${prop}, consider ${token}.`)
    }
    if (preset === 'recommended' || /var\(|url\(/iu.test(value)) return
    if (/^(?:animation|transition)(?:-duration|-delay|-timing-function)?$/u.test(prop)) {
      if (/(?:^|[\s,])(?:\d*\.)?\d+(?:ms|s)(?=$|[\s,])/iu.test(value) && !/^0(?:ms|s)$/iu.test(value)) {
        report(node, 'prefer-motion-tokens', 'Use a duration token such as var(--ui-duration).')
      } else if (/(?:^|[\s,])(?:ease(?:-in-out|-in|-out)?\b|cubic-bezier\()/iu.test(value)) {
        report(node, 'prefer-motion-tokens', 'Use an easing token such as var(--ui-ease).')
      }
    }
  })
  return results
}
