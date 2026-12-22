import { assertFluidPreferred, fluidExtension } from './fluid.mjs'

const lumenExtension = 'com.santi020k.lumen'

/** Type roles in descending size. Component CSS and every adapter rely on these names. */
export const typeRoleNames = [
  'display',
  'headline',
  'title',
  'title-sm',
  'lead',
  'body',
  'body-md',
  'body-sm',
  'label',
  'caption',
  'micro'
]

const familyReferences = new Set(['{typography.font-family.sans}', '{typography.font-family.heading}'])

const pxDimension = (value, path) => {
  if (value?.unit !== 'px' || !Number.isFinite(value.value) || value.value <= 0) {
    throw new Error(`Invalid type dimension at ${path}.`)
  }

  return value.value
}

const parseRole = (name, token) => {
  const path = `typography.text-style.${name}`
  const value = token?.$value

  if (!value || typeof value !== 'object') throw new Error(`Missing type role value at ${path}.`)

  if (!familyReferences.has(value.fontFamily)) throw new Error(`Invalid font family reference at ${path}.`)

  const fontSize = pxDimension(value.fontSize, `${path}.fontSize`)
  const { fontWeight, lineHeight } = value

  if (!Number.isInteger(fontWeight) || fontWeight < 1 || fontWeight > 1000) {
    throw new Error(`Invalid font weight at ${path}.`)
  }

  if (!Number.isFinite(lineHeight) || lineHeight < 0.8 || lineHeight > 3) {
    throw new Error(`Invalid line height at ${path}.`)
  }

  // Tracking comes from the theme (--ui-heading-tracking), so roles keep a neutral letter spacing.
  if (value.letterSpacing?.unit !== 'px' || value.letterSpacing.value !== 0) {
    throw new Error(`Type roles keep 0px letter spacing at ${path}.`)
  }

  const heading = token.$extensions?.[lumenExtension]?.heading === true
  const fluid = fluidExtension(token)
  let fluidValue

  if (fluid !== undefined) {
    const max = pxDimension(fluid.max, `${path}.$extensions.fluid.max`)

    if (max <= fontSize) throw new Error(`Fluid maximum must exceed fontSize at ${path}.`)

    fluidValue = { max, preferred: assertFluidPreferred(fluid.preferred, `${path}.$extensions.fluid.preferred`) }
  }

  if (typeof token.$description !== 'string' || token.$description.length === 0) {
    throw new Error(`Missing description at ${path}.`)
  }

  return {
    description: token.$description,
    fluid: fluidValue,
    fontSize,
    fontWeight,
    heading,
    lineHeight,
    name
  }
}

/** Reads typography.text-style from the canonical token document. */
export const parseTypeScale = source => {
  const group = source?.typography?.['text-style']

  if (!group || typeof group !== 'object') throw new Error('Missing typography.text-style tokens.')

  const names = Object.keys(group).filter(name => !name.startsWith('$'))

  if (names.join() !== typeRoleNames.join()) {
    throw new Error(`typography.text-style must list ${typeRoleNames.join(', ')} in that order.`)
  }

  const roles = names.map(name => parseRole(name, group[name]))

  for (let index = 1; index < roles.length; index += 1) {
    if (roles[index].fontSize > roles[index - 1].fontSize) {
      throw new Error(`Type role ${roles[index].name} is larger than ${roles[index - 1].name}.`)
    }
  }

  return roles
}

const rem = px => `${px / 16}rem`

const roleSize = role =>
  role.fluid ? `clamp(${rem(role.fontSize)}, ${role.fluid.preferred}, ${rem(role.fluid.max)})` : rem(role.fontSize)

/** CSS custom properties for each role: --ui-text-<role> and --ui-text-<role>-leading. */
export const generateTypeScaleCss = roles =>
  [
    '/* BEGIN:generated-type-scale */',
    ...roles.flatMap(role => [
      `    --ui-text-${role.name}: ${roleSize(role)};`,
      `    --ui-text-${role.name}-leading: ${role.lineHeight};`
    ]),
    '    /* END:generated-type-scale */'
  ].join('\n')
