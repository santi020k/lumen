'use client'

import {
  formatLumenHeadingAnchorLabel,
  type LumenHeadingAnchorLevel,
  lumenHeadingAnchorDefaults,
  normalizeLumenHeadingAnchorLevel,
  resolveLumenHeadingAnchorHref,
  resolveLumenHeadingAnchorUrl,
  resolveLumenOptionalText
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithRef, isValidElement, type ReactNode, useReducer, useSyncExternalStore } from 'react'

import { CopyButton } from './components.js'

export interface HeadingAnchorProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'id'> {
  /** Heading content. */
  children?: ReactNode
  /** Shows the copy-link button after hydration. Defaults to true. */
  copy?: boolean
  /** Announced after a successful copy. */
  copiedLabel?: string
  /** Accessible name of the copy button. `{heading}` is the section name. */
  copyLabel?: string
  /** Announced when copying fails. */
  errorLabel?: string
  /** The heading id, and the fragment the permalink points to. */
  id: string
  /** Section name used in accessible names. Defaults to the text of `children`. */
  label?: string
  /** Heading level. Defaults to 2. */
  level?: LumenHeadingAnchorLevel
  /** Accessible name of the permalink. `{heading}` is the section name. */
  linkLabel?: string
}

/** Plain text of heading content, for accessible names. */
const textOf = (node: ReactNode): string => {
  if (typeof node === 'string' || typeof node === 'number' || typeof node === 'bigint') return String(node)

  if (isValidElement<{ children?: ReactNode }>(node)) return textOf(node.props.children)

  if (typeof node === 'object' && node !== null && Symbol.iterator in node) return Array.from(node, textOf).join('')

  return ''
}

const collapse = (text: string): string => text.split(/\s+/u).filter(Boolean).join(' ')

const subscribeToLocation = (onChange: () => void): (() => void) => {
  window.addEventListener('popstate', onChange)

  window.addEventListener('hashchange', onChange)

  return () => {
    window.removeEventListener('popstate', onChange)

    window.removeEventListener('hashchange', onChange)
  }
}

// Treat the id as untrusted input: a missing or blank id renders the heading without a permalink.
const resolveHeadingId = (id: unknown): string => resolveLumenOptionalText(id) ?? ''
const readLocation = (): string => window.location.href
// No location exists while rendering on the server, so the copy button stays hidden until hydration.
const readServerLocation = (): undefined => undefined

const CopyIcon = () => (
  <svg aria-hidden="true" className="ui-heading-anchor__icon" focusable="false" viewBox="0 0 24 24">
    <rect height="12" rx="2" width="12" x="9" y="9" />
    <path d="M5 15V5a2 2 0 0 1 2-2h10" />
  </svg>
)

const CopiedIcon = () => (
  <svg aria-hidden="true" className="ui-heading-anchor__icon" focusable="false" viewBox="0 0 24 24">
    <path d="m5 12 5 5 9-10" />
  </svg>
)

const ErrorIcon = () => (
  <svg aria-hidden="true" className="ui-heading-anchor__icon" focusable="false" viewBox="0 0 24 24">
    <path d="M6 6l12 12M18 6 6 18" />
  </svg>
)

/**
 * A section heading with a permalink. The link is a plain fragment link that works without
 * JavaScript; after hydration a CopyButton copies the section's absolute URL.
 */
export const HeadingAnchor = ({
  children,
  className,
  copiedLabel,
  copy = true,
  copyLabel,
  errorLabel,
  id,
  label,
  level,
  linkLabel,
  ...props
}: HeadingAnchorProps) => {
  const resolvedLevel = normalizeLumenHeadingAnchorLevel(level)
  const Heading = `h${resolvedLevel}` as const
  const headingId = resolveHeadingId(id)
  const href = resolveLumenHeadingAnchorHref(headingId)
  const sectionName = resolveLumenOptionalText(label) ?? collapse(textOf(children))
  const location = useSyncExternalStore<string | undefined>(subscribeToLocation, readLocation, readServerLocation)
  // pushState fires no event, so focus and hover re-render to read the location again before a copy.
  const [, refresh] = useReducer((version: number) => version + 1, 0)
  const url = location === undefined ? undefined : resolveLumenHeadingAnchorUrl(headingId, location)

  return (
    <div
      className={composeClassName('ui-heading-anchor', className)}
      data-level={String(resolvedLevel)}
      data-slot="heading-anchor"
      data-ui-heading-anchor=""
      data-ui-owner="react"
      {...props}
    >
      <Heading className="ui-heading-anchor__heading" id={headingId || undefined}>
        {children}
      </Heading>
      {href !== undefined && (
        <span className="ui-heading-anchor__actions" data-slot="heading-anchor-actions">
          {/* biome-ignore lint/a11y/useAnchorContent: aria-label names the link and the # glyph is decorative, matching the Astro HeadingAnchor markup. */}
          <a
            aria-label={formatLumenHeadingAnchorLabel(linkLabel, sectionName, lumenHeadingAnchorDefaults.linkLabel)}
            className="ui-heading-anchor__link"
            data-slot="heading-anchor-link"
            href={href}
          >
            <span aria-hidden="true" className="ui-heading-anchor__hash">
              #
            </span>
          </a>
          {copy && (
            <CopyButton
              className="ui-heading-anchor__copy"
              copiedContent={<CopiedIcon />}
              copiedLabel={resolveLumenOptionalText(copiedLabel) ?? lumenHeadingAnchorDefaults.copiedLabel}
              errorContent={<ErrorIcon />}
              errorLabel={resolveLumenOptionalText(errorLabel) ?? lumenHeadingAnchorDefaults.errorLabel}
              hidden={url === undefined}
              label={formatLumenHeadingAnchorLabel(copyLabel, sectionName, lumenHeadingAnchorDefaults.copyLabel)}
              onFocus={refresh}
              onPointerEnter={refresh}
              size="icon"
              value={url ?? href}
              variant="ghost"
            >
              <CopyIcon />
            </CopyButton>
          )}
        </span>
      )}
    </div>
  )
}
