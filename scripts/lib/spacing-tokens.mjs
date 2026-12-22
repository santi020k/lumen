import { assertFluidPreferred, fluidExtension } from './fluid.mjs'

const spacingDimension = (token, name) => {
  const value = token?.$value

  if (value?.unit !== 'px' || !Number.isFinite(value.value) || value.value < 0) {
    throw new Error(`Invalid spacing dimension: space.${name}.`)
  }

  return value.value
}

const spacingTarget = (reference, path, spacing) => {
  if (typeof reference !== 'string' || !reference.startsWith('{space.') || !reference.endsWith('}')) {
    throw new Error(`Invalid layout spacing reference: ${path}.`)
  }

  const target = reference.slice(7, -1)

  if (!Object.hasOwn(spacing, target)) throw new Error(`Unknown spacing token: ${reference}.`)

  return target
}

const spacingReference = (token, name, spacing) => spacingTarget(token?.$value, `layout.${name}`, spacing)

// A fluid role grows from its $value to the fluid maximum; native platforms use the $value.
const fluidSpacing = (token, name, spacing, minimum) => {
  const fluid = fluidExtension(token)

  if (fluid === undefined) return

  const path = `layout.${name}.$extensions.fluid`
  const max = spacingTarget(fluid.max, `${path}.max`, spacing)

  if (spacing[max] <= spacing[minimum]) throw new Error(`Fluid spacing maximum must exceed its minimum: ${path}.`)

  return { max, preferred: assertFluidPreferred(fluid.preferred, `${path}.preferred`) }
}

export const parseSpacingTokens = sourceText => {
  const source = JSON.parse(sourceText)
  const spacing = {}
  const spacingRoles = {}
  const fluidSpacingRoles = {}

  if (!source.space || !source.layout) throw new Error('Missing space or layout tokens.')

  for (const [name, token] of Object.entries(source.space)) {
    if (name.startsWith('$')) continue

    spacing[name] = spacingDimension(token, name)
  }

  for (const [name, token] of Object.entries(source.layout)) {
    if (name.startsWith('$')) continue

    spacingRoles[name] = spacingReference(token, name, spacing)

    const fluid = fluidSpacing(token, name, spacing, spacingRoles[name])

    if (fluid) fluidSpacingRoles[name] = fluid
  }

  for (const role of ['related', 'group', 'section', 'inset', 'page']) {
    if (!Object.hasOwn(spacingRoles, role)) throw new Error(`Missing layout spacing role: ${role}.`)
  }

  return { fluidSpacingRoles, spacing, spacingRoles }
}

const roleCss = (name, token, fluid) =>
  fluid
    ? `  --ui-space-${name}: clamp(var(--ui-space-${token}), ${fluid.preferred}, var(--ui-space-${fluid.max}));`
    : `  --ui-space-${name}: var(--ui-space-${token});`

export const generateSpacingCss = ({ fluidSpacingRoles = {}, spacing, spacingRoles }) =>
  [
    '  /* BEGIN:generated-spacing */',
    ...Object.entries(spacing).map(([name, value]) => `  --ui-space-${name}: ${value / 16}rem;`),
    ...Object.entries(spacingRoles).map(([name, token]) => roleCss(name, token, fluidSpacingRoles[name])),
    '  /* END:generated-spacing */'
  ].join('\n')
