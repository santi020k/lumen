// Local maintenance plugin, separate from the published read-only exporter.
const showReport = (api, report) => {
  const json = JSON.stringify(report, null, 2).replaceAll('&', '&amp;').replaceAll('<', '&lt;')
  const guidance = report.catalogEntriesForReview
    ? 'Review the three component keys against the public library before updating the catalog.'
    : 'Some component keys are missing or repeated. Retrieve the final keys from the library before updating the catalog.'

  api.showUI(
    `<!doctype html>
      <style>
        body { margin: 16px; font: 13px/1.5 system-ui; color: var(--figma-color-text); background: var(--figma-color-bg) }
        textarea { width: 100%; height: 300px; box-sizing: border-box; margin-top: 6px; padding: 10px;
          background: var(--figma-color-bg-secondary); color: inherit; border: 1px solid var(--figma-color-border);
          border-radius: 6px; font: 12px/1.5 monospace; resize: none }
      </style>
      <p>${guidance}</p>
      <label>Copy the report before closing this window.<textarea readonly>${json}</textarea></label>`,
    { title: 'Three source assets added', width: 460, height: 420, themeColors: true }
  )
}

const installLumenAssets = async api => {
  let fileKey
  try {
    fileKey = api.fileKey
  } catch {
    // Figma restricts this getter to private plugins. The source checks below always apply.
  }
  if (fileKey !== undefined && fileKey !== 'luQW2pTQ3jGGxSFPAAsfa9') {
    throw new Error('Open the canonical Lumen UI Library before installing these assets.')
  }
  const page = await api.getNodeByIdAsync('51:2')
  if (page?.type !== 'PAGE' || page.name !== 'Messaging and Layout')
    throw new Error('Open the Lumen UI Library source.')
  const parent = await api.getNodeByIdAsync('51:3')
  if (
    parent?.type !== 'FRAME' ||
    parent.parent?.id !== page.id ||
    parent.name !== 'Messaging and Layout / Page' ||
    parent.layoutMode !== 'VERTICAL' ||
    parent.primaryAxisSizingMode !== 'AUTO'
  ) {
    throw new Error('Check the Messaging and Layout frame before adding components.')
  }
  // A duplicated file can retain node IDs and names. Component keys identify the source library.
  const swipeCard = await api.getNodeByIdAsync('754:1221')
  if (
    (swipeCard?.type !== 'COMPONENT' && swipeCard?.type !== 'COMPONENT_SET') ||
    swipeCard.remote ||
    swipeCard.name !== 'SwipeCard' ||
    swipeCard.key !== 'c20dfd98dcb823d390134fea28d0d9df6fc0c7a9'
  ) {
    throw new Error('The SwipeCard key does not match the Lumen UI Library source.')
  }
  await api.setCurrentPageAsync(page)
  const sectionName = 'V7 / Notices and workspace layout'
  const families = ['Banner', 'SiteFooterGroup', 'WorkspacePanel']
  const existing = parent.findAll(
    node => (node.type === 'COMPONENT' || node.type === 'COMPONENT_SET') && families.includes(node.name)
  )
  if (existing.length || parent.children.some(node => node.name === sectionName)) {
    throw new Error('A v7 section or asset is already present. Inspect that section before continuing.')
  }

  const variables = new Map()
  for (const [id, name] of [
    ['3:3', 'color/canvas'],
    ['3:4', 'color/surface'],
    ['3:7', 'color/line'],
    ['3:8', 'color/ink'],
    ['3:9', 'color/ink-soft'],
    ['3:13', 'color/brand-soft'],
    ['3:37', 'radius/lg'],
    ['596:337', 'space/sm'],
    ['596:339', 'space/lg'],
    ['596:340', 'space/xl'],
    ['596:341', 'space/2xl']
  ]) {
    const variable = await api.variables.getVariableByIdAsync(`VariableID:${id}`)
    if (variable?.name !== name) throw new Error(`Missing foundation ${name}.`)
    variables.set(name, variable)
  }
  const styles = await api.getLocalTextStylesAsync()
  const typography = new Map()
  for (const name of ['Doc/eyebrow', 'Doc/card-title', 'Doc/body', 'UI/body-md']) {
    const style = styles.find(item => item.name === name)
    if (!style) throw new Error(`Missing style ${name}.`)
    await api.loadFontAsync(style.fontName)
    typography.set(name, style)
  }
  const paint = name =>
    api.variables.setBoundVariableForPaint(
      { type: 'SOLID', color: { r: 0, g: 0, b: 0 } },
      'color',
      variables.get(`color/${name}`)
    )
  // Figma adds each new node to the page before we can move it into its intended parent.
  const created = []
  const append = (target, node) => {
    created.push(node)
    target.appendChild(node)
    return node
  }
  const frame = (target, name, width, gap, component = false) => {
    const node = append(target, component ? api.createComponent() : api.createFrame())
    node.name = name
    node.layoutMode = 'VERTICAL'
    node.resize(width, 32)
    node.primaryAxisSizingMode = 'AUTO'
    node.counterAxisSizingMode = 'FIXED'
    node.fills = []
    node.clipsContent = false
    node.setBoundVariable('itemSpacing', variables.get(`space/${gap}`))
    return node
  }
  const pad = (node, x, y) => {
    for (const key of ['paddingLeft', 'paddingRight']) node.setBoundVariable(key, variables.get(`space/${x}`))
    for (const key of ['paddingTop', 'paddingBottom']) node.setBoundVariable(key, variables.get(`space/${y}`))
  }
  const label = async (target, name, copy, role, color, owner) => {
    const style = typography.get(role)
    const text = append(target, api.createText())
    text.name = name
    text.fontName = style.fontName
    text.characters = copy
    await text.setTextStyleIdAsync(style.id)
    text.resize(target.width - target.paddingLeft - target.paddingRight, 24)
    text.textAutoResize = 'HEIGHT'
    text.layoutSizingHorizontal = 'FILL'
    text.fills = [paint(color)]
    if (owner) text.componentPropertyReferences = { characters: owner.addComponentProperty(name, 'TEXT', copy) }
    return text
  }

  try {
    const section = frame(parent, sectionName, 1248, 'xl')
    section.fills = [paint('canvas')]
    section.setBoundVariable('paddingTop', variables.get('space/xl'))
    section.setBoundVariable('paddingBottom', variables.get('space/xl'))
    await label(section, 'Release eyebrow', 'LUMEN 7', 'Doc/eyebrow', 'ink-soft')
    await label(section, 'Section heading', 'Notices and workspace layout', 'Doc/card-title', 'ink')

    const specimen = async (name, width, guidance) => {
      const block = frame(section, `${name} / Specimens`, 1248, 'lg')
      await label(block, `${name} / Heading`, name, 'Doc/card-title', 'ink')
      await label(block, `${name} / Guidance`, guidance, 'Doc/body', 'ink-soft')
      const component = frame(block, name, width, 'sm', true)
      component.description = guidance
      return component
    }
    const banner = await specimen(
      'Banner',
      1120,
      'Place an announcement above navigation. Set sticky positioning in code.'
    )
    pad(banner, '2xl', 'sm')
    banner.fills = [paint('brand-soft')]
    banner.strokes = [paint('line')]
    banner.strokeTopWeight = 0
    banner.strokeRightWeight = 0
    banner.strokeBottomWeight = 1
    banner.strokeLeftWeight = 0
    const message = await label(
      banner,
      'Message',
      'You’re reading the archive. Visit the current documentation for the latest changes.',
      'UI/body-md',
      'ink',
      banner
    )
    message.textAlignHorizontal = 'CENTER'

    const footer = await specimen(
      'SiteFooterGroup',
      240,
      'Group related links under a short heading. Set destinations in the application.'
    )
    await label(footer, 'Title', 'Resources', 'Doc/eyebrow', 'ink', footer)
    for (const [index, copy] of ['Documentation', 'Examples', 'Release notes'].entries()) {
      await label(footer, `Link ${index + 1}`, copy, 'UI/body-md', 'ink-soft', footer)
    }

    const panel = await specimen(
      'WorkspacePanel',
      720,
      'Group related controls in a named panel. Rail layout places the heading alongside the body at 56rem.'
    )
    panel.setBoundVariable('itemSpacing', variables.get('space/lg'))
    const surface = name => {
      const node = frame(panel, name, 720, 'sm')
      node.layoutSizingHorizontal = 'FILL'
      node.fills = [paint('surface')]
      node.setBoundVariable('cornerRadius', variables.get('radius/lg'))
      pad(node, 'xl', 'xl')
      return node
    }
    const heading = surface('Header')
    await label(heading, 'Title', 'Team access', 'Doc/card-title', 'ink', panel)
    const description = await label(
      heading,
      'Description',
      'Choose who can open this workspace and invite new members.',
      'UI/body-md',
      'ink-soft',
      panel
    )
    description.componentPropertyReferences = {
      ...description.componentPropertyReferences,
      visible: panel.addComponentProperty('Show description', 'BOOLEAN', true)
    }
    await label(surface('Body'), 'Content', 'Only invited members have access.', 'UI/body-md', 'ink', panel)

    const nodes = [banner, footer, panel]
    for (const node of nodes) {
      if (
        node.width <= 0 ||
        node.height <= 0 ||
        node.findAll(child => child.type === 'TEXT' && child.width <= 0).length
      ) {
        throw new Error(`Review the dimensions of ${node.name}.`)
      }
    }
    page.selection = nodes
    api.viewport.scrollAndZoomIntoView([section])
    const components = nodes.map(node => ({ name: node.name, id: node.id, key: node.key ?? '' }))
    const keys = new Set(components.map(component => component.key))
    // No guessed keys or name-only matches. A local component can still be waiting for its key.
    const complete =
      keys.size === families.length &&
      families.every(name =>
        components.some(component => component.name === name && /^[0-9a-f]{40}$/u.test(component.key))
      )
    showReport(api, {
      components,
      catalogEntriesForReview: complete ? Object.fromEntries(components.map(({ name, key }) => [name, key])) : null,
      createdNodeIds: created.map(node => node.id),
      mutatedNodeIds: [parent.id]
    })
  } catch (error) {
    for (const node of created.reverse()) {
      if (!node.removed) node.remove()
    }
    throw error
  }
}

const plugin = globalThis.figma
installLumenAssets(plugin).catch(error =>
  plugin.closePlugin(error instanceof Error ? error.message : 'Unable to update this library.')
)
