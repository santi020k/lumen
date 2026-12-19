// Lucide icon names that Lumen published and Lucide later renamed. Lumen keeps each name on every
// platform and draws the icon Lucide renamed it to, so code written against an earlier catalog keeps
// working. Add a row when a Lucide update renames an icon Lumen already shipped; Lucide 1.94 keeps
// each of these names as an alias of the icon on the right.
export const lucideRenamedIconNames = Object.freeze({
  // Lucide 1.85 to 1.94 (Lumen 7)
  accessibility: 'person-wheelchair-mobility',
  bike: 'person-cycling',
  'link-2': 'link-horizontal',
  'link-2-off': 'link-horizontal-off',
  'navigation-2': 'navigation-vertical',
  'navigation-2-off': 'navigation-vertical-off',
  'person-standing': 'person-arms-spread',
  'square-split-horizontal': 'square-axis-vertical',
  'square-split-vertical': 'square-axis-horizontal',
  unlink: 'link-broken',
  'unlink-2': 'link-horizontal-broken'
})

/** Lucide's export name for an icon name, such as `Link2Off` for `link-2-off`. */
const lucideExportName = name => name.replaceAll(/(?:^|-)([a-z0-9])/g, (_, character) => character.toUpperCase())

/**
 * The renamed icons in Lucide's `icons` record: each former name with its former export name and the
 * icon Lucide now publishes under the new name. Throws when the table no longer matches Lucide.
 */
export const lucideRenamedIcons = lucideIcons => {
  const byName = new Map(Object.entries(lucideIcons).map(([exportName, icon]) => [icon.name, { exportName, icon }]))

  return Object.entries(lucideRenamedIconNames).map(([name, lucideName]) => {
    if (byName.has(name)) throw new Error(`Lucide publishes ${name} again; remove it from the renamed icon table.`)

    const current = byName.get(lucideName)

    if (!current) throw new Error(`Lucide has no icon named ${lucideName}, the new name of ${name}.`)

    return { exportName: lucideExportName(name), icon: current.icon, lucideExportName: current.exportName, name }
  })
}
