import { findCssGroupEnd, readCssNodes, skipCssLiteral, splitCssSelectors } from './css-source.mjs'

const cssFamily = name => name.split('__')[0].split('--')[0]

const motionVariantAliases = (family, variants) =>
  Object.fromEntries(variants.map(variant => [`${family}-${variant}`, family]))

// Structural siblings that intentionally share classes on the same rendered element. Motion
// modifiers are single-hyphen classes, so they would otherwise become parts no component loads.
export const cssFamilyAliases = {
  'button-link': 'button',
  'code-tabs': 'tabs',
  'date-picker-field': 'date-picker',
  'dialog-footer': 'dialog',
  'input-otp-field': 'input-otp',
  'select-field': 'select',
  'table-scroll': 'table',
  'table-wrap': 'table',
  ...motionVariantAliases('motion-duration', ['fast', 'standard', 'slow', 'entrance', 'scene']),
  ...Object.fromEntries(['sm', 'md', 'lg'].map(size => [`reveal-distance-${size}`, 'reveal-motion'])),
  ...motionVariantAliases('reveal-group', ['fade', 'slide-up', 'scale', 'curtain', 'rule']),
  ...motionVariantAliases('scroll-reveal', ['fade', 'slide-up', 'scale', 'curtain', 'rule'])
}

export const normalizeCssFamily = name => cssFamilyAliases[cssFamily(name)] ?? cssFamily(name)

const familyNames = selector => [...selector.matchAll(/\.ui-([a-z][\w-]*)/g)].map(match => normalizeCssFamily(match[1]))

/** Attribute-only selectors are public behavior hooks with corresponding style owners. */
const attributeFamily = selector => {
  for (const family of ['kanban', 'amount-field', 'schedule', 'carousel', 'list-box', 'visual-effect']) {
    if (selector.includes(`[data-ui-${family}`)) return [family]
  }

  if (selector.includes('[data-ui-tabs-layout]')) return ['tabs']

  if (selector.includes('[data-slot="dot-field"]')) return ['dot-field']

  // View transitions are drawn on the root, but only a theme toggle starts this one.
  if (selector.includes('[data-ui-theme-dots]')) return ['theme-toggle']

  const customElement = /(?:^|\s|>)(?:lumen-)([a-z][\w-]*)/.exec(selector)

  return customElement ? [normalizeCssFamily(customElement[1])] : []
}

const outerSelector = selector => {
  let visible = ''

  for (let index = 0; index < selector.length; index += 1) {
    const literalEnd = skipCssLiteral(selector, index)

    if (literalEnd !== index) {
      index = literalEnd

      continue
    }

    if (selector[index] === '(' || selector[index] === '[') {
      index = findCssGroupEnd(selector, index)

      continue
    }

    visible += selector[index]
  }

  return visible
}

/** Find the closest styled compound selector, ignoring classes in negative/relational arguments. */
export const selectorFamilies = selector => {
  const compounds = outerSelector(selector).split(/[\s>+~]+/u)

  for (const compound of compounds.reverse()) {
    const families = familyNames(compound)

    if (families.length) return [...new Set(families)]
  }

  if (selector.startsWith(':is(') || selector.startsWith(':where(')) {
    const start = selector.indexOf('(')
    const end = findCssGroupEnd(selector, start)

    return [...new Set(splitCssSelectors(selector.slice(start + 1, end)).flatMap(selectorFamilies))]
  }

  return attributeFamily(selector)
}

const wrapRule = (text, ancestors) => ancestors.reduceRight((body, header) => `${header} {\n${body}\n}`, text)

// Pseudo-classes and pseudo-elements every supported browser parses. One unknown pseudo drops a whole
// selector list, so a selector using anything else, such as a vendor prefix or :has(), keeps its own rule.
const compatiblePseudos = new Set(
  `:active :after :before :checked :default :disabled :empty :enabled :first-child :first-letter :first-line
   :first-of-type :focus :focus-visible :focus-within :hover :in-range :indeterminate :invalid :is :lang
   :last-child :last-of-type :link :not :nth-child :nth-last-child :nth-last-of-type :nth-of-type :only-child
   :only-of-type :optional :out-of-range :placeholder-shown :read-only :read-write :required :root :scope
   :target :valid :visited :where ::after ::before ::first-letter ::first-line ::marker ::placeholder ::selection`.split(
    /\s+/u
  )
)

/** Whether a selector can share a selector list without risking the rest of the list. */
const canGroupSelector = selector => {
  for (let index = 0; index < selector.length; index += 1) {
    const literalEnd = skipCssLiteral(selector, index)

    if (literalEnd !== index) {
      index = literalEnd

      continue
    }

    // Attribute values may contain colons that are not pseudos.
    if (selector[index] === '[') {
      index = findCssGroupEnd(selector, index)

      continue
    }

    // The selector argument in :nth-child(… of S) needs newer browser support.
    if (
      selector.slice(index, index + 2).toLowerCase() === 'of' &&
      /[\s(]/u.test(selector[index - 1] ?? '') &&
      /\s/u.test(selector[index + 2] ?? '')
    )
      return false

    if (selector[index] !== ':') continue

    let end = selector[index + 1] === ':' ? index + 2 : index + 1

    while (end < selector.length && /[\w-]/u.test(selector[end])) end += 1

    if (!compatiblePseudos.has(selector.slice(index, end).toLowerCase())) return false

    // Keep scanning arguments so nested pseudos such as :not(:has(...)) are checked too.
    index = end - 1
  }

  return true
}

/** Write one source rule's selectors for one owner: safe selectors share a list, the rest stand alone. */
const ownerRules = (selectors, body, ancestors) => {
  if (selectors.length === 1) return [wrapRule(`${selectors[0]} {${body}}`, ancestors)]
  const shared = selectors.filter(canGroupSelector)
  const grouped = new Set(shared)
  const texts = []
  let sharedWritten = false

  for (const selector of selectors) {
    if (!grouped.has(selector)) {
      texts.push(wrapRule(`${selector} {${body}}`, ancestors))
    } else if (!sharedWritten) {
      // The rule's body is the same for every selector, so writing the list once keeps the cascade.
      texts.push(wrapRule(`${shared.join(',\n')} {${body}}`, ancestors))

      sharedWritten = true
    }
  }

  return texts
}

// Only appearance selectors belong to opt-ins. DeviceFrame's __glass is physical hardware.
const appearanceEntry = selector => {
  if (selector.includes('[data-lumen-preset="glass"]') || /\.ui-[\w-]+--glass\b/u.test(selector)) return 'effects/glass'

  if (selector.includes('[data-theme="santi020k-') || selector.includes('[data-code-theme="santi020k"]'))
    return 'themes/santi020k'
}

// A scoped appearance owns the whole block; its lower boundary may name a different theme.
const appearanceBlockEntry = header => {
  if (header === '@layer lumen.glass') return 'effects/glass'

  if (!header.startsWith('@scope (')) return

  const start = header.indexOf('(')

  return appearanceEntry(header.slice(start, findCssGroupEnd(header, start)))
}

const presetAppearanceEntry = rule => {
  const entry = appearanceEntry(rule.header)

  if (entry) return entry

  if (rule.body.includes('--_lg-')) return 'effects/glass'
}

const keyframeFamily = header => {
  if (header === '@keyframes ui-liquid-press' || header === '@property --_ui-button-angle') return 'button'

  if (/^@keyframes ui-button-(?:orbit|shine|launch)$/u.test(header)) return 'button'

  if (header === '@keyframes ui-liquid-level') return 'progress'

  if (/^@keyframes ui-map-(?:enter|pulse)$/u.test(header)) return 'world-map'

  if (/^@keyframes ui-animated-portrait-(?:float|pulse|reveal|spin|spin-reverse)$/u.test(header))
    return 'animated-portrait'

  if (header === '@keyframes ui-particle-drift') return 'particles'

  if (header === '@keyframes ui-thread-travel') return 'thread'

  if (header === '@keyframes ui-dot-status-pulse') return 'dot-status'

  if (header === '@keyframes ui-seat-map-held') return 'seat-map'

  if (/^@keyframes ui-split-text-(?:rise|fade|wave|ripple|cascade|blur|roll|scatter|dots)$/u.test(header))
    return 'split-text'

  if (/^@keyframes ui-marquee-scroll(?:-rtl|-y)?$/u.test(header)) return 'marquee'

  // ScrollReveal and RevealGroup share the distance classes and clipping keyframes.
  if (/^@keyframes ui-reveal-(?:curtain|rule|rule-rtl)$/u.test(header)) return 'reveal-motion'

  if (header === '@keyframes ui-parallax') return 'parallax'

  // The registration travels with the only component that animates the property.
  if (header === '@keyframes ui-view-progress' || header === '@property --ui-view-progress') return 'view-progress'

  // Curved edges register and animate their own progress next to ViewProgress.
  if (/^@(?:keyframes ui-|property --_ui-)view-progress-curve-(?:top|bottom)$/u.test(header)) return 'view-progress'

  if (header === '@keyframes ui-theme-toggle-border-spin' || header === '@property --_ui-theme-toggle-border-angle')
    return 'theme-toggle'

  if (header === '@keyframes ui-theme-dots' || header === '@property --_ui-theme-dots-radius') return 'theme-toggle'

  if (/^@keyframes ui-(?:aurora|path-draw|effect-depth)$/u.test(header)) return 'visual-effect'

  if (header === '@keyframes ui-copy-button-feedback') return 'copy-button'

  if (header === '@keyframes ui-date-picker-enter') return 'date-picker'

  if (header === '@keyframes ui-chart-state') return 'chart'

  if (header === '@keyframes ui-odometer-roll') return 'animated-number'

  // The header draws the top scroll edge and the footer, which shares the Dialog part, the bottom one.
  if (header === '@keyframes ui-dialog-edge-start') return 'dialog-header'

  if (header === '@keyframes ui-dialog-edge-end') return 'dialog'

  if (/^@(?:keyframes ui-|property --_ui-)dialog-fade-(?:start|end)$/u.test(header)) return 'dialog-body'

  if (/^@keyframes ui-dialog-(?:wash-in|icon-in|icon-ring)$/u.test(header)) return 'dialog'

  if (header === '@keyframes ui-table-pinned-edge') return 'table'

  // Scroll-driven fades register their lengths next to the only component that animates them.
  if (/^@(?:keyframes ui-|property --_ui-)install-command-fade-(?:start|end)$/u.test(header)) return 'install-command'

  if (/^@(?:keyframes ui-|property --_ui-)message-scroller-fade-(?:start|end)$/u.test(header)) return 'message-scroller'
}

const partitionTokens = (source, foundation, appearances, ancestors) => {
  for (const rule of readCssNodes(source)) {
    if (rule.header.startsWith('@')) {
      if (rule.body === null) throw new Error(`Unexpected token layer statement: ${rule.header}`)

      partitionTokens(rule.body, foundation, appearances, [...ancestors, rule.header])

      continue
    }

    const entry = presetAppearanceEntry(rule)
    // Keep optional palettes above base defaults even if a bundler reverses the imports.
    // Base and scoped default resets use the same selectors for their glass variables.
    // Reduced travel must outrank a nested preset's motion defaults regardless of import order.
    const layer =
      entry || rule.header.startsWith('[data-ui-motion="reduce"]')
        ? '@layer lumen.tokens'
        : '@layer lumen.tokens.foundation'
    const palette = entry ? appearances[entry] : foundation
    const declarations = readCssNodes(`${rule.body.trimEnd()};`).filter(node => node.header)

    const groups = Map.groupBy(declarations, node =>
      !entry && (node.header.startsWith('--glass-') || node.header.startsWith('--_ld-glass-'))
        ? appearances['effects/glass']
        : palette
    )

    for (const [target, values] of groups) {
      target.push(wrapRule(values.map(node => node.text).join('\n'), [...ancestors, layer, rule.header]))
    }
  }
}

/** Partition the full stylesheet into the shared foundation, appearances and component parts. */
export const partitionComponentCss = sources => {
  const foundation = []
  const appearances = { 'themes/santi020k': [], 'effects/glass': [] }
  const rules = []
  const rootStyles = []
  const parents = new Map()

  const representative = family => {
    if (!parents.has(family)) parents.set(family, family)

    const parent = parents.get(family)

    if (parent === family) return family

    const root = representative(parent)

    parents.set(family, root)

    return root
  }

  const addSelectors = (header, body, ancestors) => {
    const optionalSelectors = new Map()
    const foundationSelectors = []
    const componentSelectors = []

    for (const selector of splitCssSelectors(header)) {
      const entry = appearanceEntry(selector)

      if (entry) {
        const selectors = optionalSelectors.get(entry) ?? []

        selectors.push(selector)

        optionalSelectors.set(entry, selectors)

        continue
      }

      const families = selectorFamilies(selector)

      if (!families.length) {
        foundationSelectors.push(selector)

        continue
      }

      for (const family of families) representative(family)

      for (const family of families.slice(1)) parents.set(representative(family), representative(families[0]))

      componentSelectors.push({ families, selector })
    }

    if (foundationSelectors.length) foundation.push(...ownerRules(foundationSelectors, body, ancestors))

    // Owners are known only after every rule has merged its families, so group them when writing parts.
    if (componentSelectors.length) rules.push({ ancestors, body, selectors: componentSelectors })

    for (const [entry, selectors] of optionalSelectors) {
      appearances[entry].push(wrapRule(`${selectors.join(',\n')} {${body}}`, ancestors))
    }
  }

  const addStatement = (header, text, ancestors) => {
    if (!header.startsWith('@import')) foundation.push(wrapRule(text, ancestors))
  }

  // Ship each root's font and box sizing with its component. A nested layer keeps the
  // zero-specificity heading overrides ahead of these defaults in either import order.
  const addBase = (body, ancestors) => {
    const shared = []

    for (const rule of readCssNodes(body)) {
      if (!rule.header.startsWith(':where(') || !rule.body?.includes('font-family: var(--ui-font);')) {
        shared.push(rule.text)

        continue
      }

      for (const selector of splitCssSelectors(rule.header.slice(':where('.length, -1))) {
        if (!/^\.ui-[a-z][a-z\d-]*$/u.test(selector)) throw new Error(`Unexpected font root: ${selector}`)

        const family = normalizeCssFamily(selector.slice('.ui-'.length))
        const text = wrapRule(`:where(${selector}) {${rule.body}}`, [...ancestors, '@layer lumen.base.roots'])

        rootStyles.push({ family, text })
      }
    }

    if (shared.length) foundation.push(wrapRule(shared.join('\n\n'), [...ancestors, '@layer lumen.base']))
  }

  const visit = (source, ancestors = []) => {
    for (const node of readCssNodes(source)) {
      const { header, body, text } = node

      if (body === null) {
        addStatement(header, text, ancestors)

        continue
      }

      const appearance = appearanceBlockEntry(header)
      const animationOwner = keyframeFamily(header)

      if (header === '@layer lumen.tokens') {
        partitionTokens(body, foundation, appearances, ancestors)
      } else if (appearance) {
        appearances[appearance].push(wrapRule(text, ancestors))
      } else if (header === '@layer lumen.base') {
        addBase(body, ancestors)
      } else if (/^@(layer|media|supports|container|scope|starting-style)\b/u.test(header)) {
        visit(body, [...ancestors, header])
      } else if (animationOwner) {
        representative(animationOwner)

        rules.push({ families: [animationOwner], text: wrapRule(text, ancestors) })
      } else if (header.startsWith('@')) {
        foundation.push(wrapRule(text, ancestors))
      } else {
        addSelectors(header, body, ancestors)
      }
    }
  }

  for (const source of sources) visit(source)

  const parts = new Map()

  const addToPart = (owner, texts) => {
    const previous = parts.get(owner) ?? []

    previous.push(...texts)

    parts.set(owner, previous)
  }

  for (const rule of rules) {
    if (rule.text) {
      addToPart(representative(rule.families[0]), [rule.text])

      continue
    }

    // Selectors of one source rule are adjacent in each part, so one list per owner keeps the cascade.
    const owners = Map.groupBy(rule.selectors, ({ families }) => representative(families[0]))

    for (const [owner, entries] of owners) {
      addToPart(
        owner,
        ownerRules(
          entries.map(entry => entry.selector),
          rule.body,
          rule.ancestors
        )
      )
    }
  }

  // Resolve aliases after collecting all selectors, without changing the order of component parts.
  for (const { family, text } of rootStyles) {
    const owner = representative(family)
    const part = parts.get(owner) ?? []

    part.unshift(text)
    parts.set(owner, part)
  }

  return {
    appearances,
    foundation: foundation.join('\n\n'),
    parts: new Map([...parts].map(([name, values]) => [name, values.join('\n\n')])),
    families: new Map([...parents.keys()].map(family => [family, representative(family)]))
  }
}
