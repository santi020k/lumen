import { Fragment, isValidElement, type ReactNode } from 'react'

import type { SelectOption } from './hooks.js'

const readProp = (props: unknown, key: string): unknown => {
  if (typeof props !== 'object' || props === null) return undefined

  const value: unknown = Object.getOwnPropertyDescriptor(props, key)?.value

  return value
}

const flattenNodes = (node: unknown): unknown[] => {
  if (!Array.isArray(node)) return [node]

  const items: readonly unknown[] = node

  return items.flatMap(item => flattenNodes(item))
}

const readText = (node: unknown): string =>
  flattenNodes(node)
    .map(child => {
      if (typeof child === 'string' || typeof child === 'number') return String(child)

      if (isValidElement(child)) return readText(readProp(child.props, 'children'))

      return ''
    })
    .join('')

// Native options collapse their text whitespace for both the label and the implicit value.
const collapseWhitespace = (text: string): string => text.split(/\s+/u).filter(Boolean).join(' ')

const toOption = (props: unknown, groupDisabled: boolean): SelectOption => {
  const text = collapseWhitespace(readText(readProp(props, 'children')))
  const label = readProp(props, 'label')
  const value = readProp(props, 'value')

  return {
    disabled: groupDisabled || readProp(props, 'disabled') === true,
    label: typeof label === 'string' && label ? label : text,
    value: typeof value === 'string' || typeof value === 'number' ? String(value) : text
  }
}

const parseNodes = (node: unknown, groupDisabled: boolean): SelectOption[] =>
  flattenNodes(node).flatMap(child => {
    if (!isValidElement(child)) return []

    const childNodes = readProp(child.props, 'children')

    if (child.type === Fragment) return parseNodes(childNodes, groupDisabled)

    if (child.type === 'optgroup') {
      return parseNodes(childNodes, groupDisabled || readProp(child.props, 'disabled') === true)
    }

    return child.type === 'option' ? [toOption(child.props, groupDisabled)] : []
  })

/**
 * Reads declarative `<option>` and `<optgroup>` children, including fragments, into Select options.
 * Disabled groups disable their options; other elements are ignored, matching native parsing.
 */
export const parseSelectChildren = (children: ReactNode): SelectOption[] => parseNodes(children, false)

const findFirstOption = (node: unknown, direct: boolean): { direct: boolean; option: SelectOption } | undefined => {
  for (const child of flattenNodes(node)) {
    if (!isValidElement(child)) continue

    const childNodes = readProp(child.props, 'children')
    const found = child.type === Fragment ? findFirstOption(childNodes, direct) : undefined

    if (found) return found

    if (child.type === 'optgroup') {
      const grouped = findFirstOption(childNodes, false)

      if (grouped) return grouped
    }

    if (child.type === 'option') return { direct, option: toOption(child.props, false) }
  }

  return undefined
}

/**
 * True when the first declarative option is a direct `<option>` child with an empty value: the
 * native placeholder label option, which keeps `required` meaningful.
 */
export const hasSelectPlaceholderLabelChild = (children: ReactNode): boolean => {
  const first = findFirstOption(children, true)

  return first?.direct === true && first.option.value === ''
}
