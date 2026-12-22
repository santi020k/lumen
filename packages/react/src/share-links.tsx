'use client'

import {
  canLumenShareNatively,
  composeClassName,
  createLumenShareLinks,
  type LumenNativeShareResult,
  type LumenShareInput,
  type LumenShareLink,
  type LumenShareTarget,
  requestLumenNativeShare,
  resolveLumenShareUrl,
  restoreLumenShareFocus
} from '@santi020k/lumen-core'
import { type ComponentPropsWithoutRef, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import { Button, CopyButton } from './components.js'

export interface ShareLinksProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'title'> {
  copy?: boolean
  copiedLabel?: string
  copyErrorLabel?: string
  copyLabel?: string
  label?: string
  labels?: Partial<Record<LumenShareTarget, string>>
  nativeShare?: boolean
  nativeShareLabel?: string
  newTabLabel?: string
  /** Called with the native share outcome, after focus returns to the button if the share sheet dropped it. */
  onShareResult?: (result: LumenNativeShareResult) => void
  /** Called when a native share begins. A press on a pending share does not call it. */
  onShareStart?: () => void
  recoveryLabel?: string
  targets?: readonly LumenShareTarget[]
  text?: string
  title?: string
  /** Absolute HTTP(S) URL. Relative or unsafe values render nothing so server and client output match. */
  url: string
  variant?: 'inline' | 'stacked'
}

const subscribeToNothing = (): (() => void) => () => undefined
const readNativeShareSupport = (): boolean => typeof navigator !== 'undefined' && canLumenShareNatively(navigator)
const readServerNativeShareSupport = (): boolean => false

/** Server and hydration output stay hidden; the client snapshot reveals native share when supported. */
const useNativeShareSupport = (): boolean =>
  useSyncExternalStore(subscribeToNothing, readNativeShareSupport, readServerNativeShareSupport)

interface NativeShareItemProps {
  input: LumenShareInput
  label: string
  onShareResult: ((result: LumenNativeShareResult) => void) | undefined
  onShareStart: (() => void) | undefined
}

const NativeShareItem = ({ input, label, onShareResult, onShareStart }: NativeShareItemProps) => {
  const supported = useNativeShareSupport()
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true

    return () => {
      mountedRef.current = false
    }
  }, [])

  const settle = async (button: HTMLElement): Promise<void> => {
    // requestLumenNativeShare resolves every outcome, so the busy state always clears.
    const result = await requestLumenNativeShare(navigator, input)

    busyRef.current = false

    if (!mountedRef.current) return

    setBusy(false)

    restoreLumenShareFocus(button)

    onShareResult?.(result)
  }

  const share = (button: HTMLElement): void => {
    if (busyRef.current) return

    busyRef.current = true
    button.focus({ preventScroll: true })

    setBusy(true)

    try {
      onShareStart?.()
    } finally {
      // Like a throwing DOM listener, a throwing onShareStart still reports its error without
      // cancelling the share or leaving the button busy.
      settle(button).catch(() => undefined)
    }
  }

  return (
    <li className="ui-share-links__item" data-slot="share-links-native" hidden={!supported}>
      <Button
        aria-busy={busy || undefined}
        className="ui-share-links__native"
        data-ui-owner="react"
        data-ui-share-native=""
        hidden={!supported}
        onClick={event => {
          share(event.currentTarget)
        }}
        variant="outline"
      >
        {label}
      </Button>
    </li>
  )
}

const ShareLinkItem = ({ link, newTabLabel }: { link: LumenShareLink; newTabLabel: string }) => (
  <li className="ui-share-links__item" data-slot="share-links-target" data-target={link.target}>
    <a
      className="ui-share-links__link"
      data-target={link.target}
      href={link.href}
      rel={link.newTab ? 'noopener noreferrer' : undefined}
      target={link.newTab ? '_blank' : undefined}
    >
      {link.label}
      {link.newTab && <span className="ui-sr-only">{` ${newTabLabel}`}</span>}
    </a>
  </li>
)

interface CopyLinkItemProps {
  copiedLabel: string | undefined
  copyErrorLabel: string | undefined
  copyLabel: string | undefined
  recoveryLabel: string | undefined
  url: string
}

const CopyLinkItem = ({
  copiedLabel = 'Link copied',
  copyErrorLabel = 'Could not copy the link',
  copyLabel = 'Copy link',
  recoveryLabel = 'Copy the link manually',
  url
}: CopyLinkItemProps) => (
  <li className="ui-share-links__item" data-slot="share-links-copy">
    <CopyButton
      copiedLabel={copiedLabel}
      errorLabel={copyErrorLabel}
      label={copyLabel}
      recoveryLabel={recoveryLabel}
      value={url}
    >
      {copyLabel}
    </CopyButton>
  </li>
)

/** An explicit author `aria-label` names the group ahead of the `label` default, as in Astro. */
const groupLabel = (ariaLabel: string | undefined, label: string): string => ariaLabel ?? label

export const ShareLinks = ({
  'aria-label': ariaLabel,
  className,
  copy = true,
  copiedLabel,
  copyErrorLabel,
  copyLabel,
  label = 'Share',
  labels,
  nativeShare = false,
  nativeShareLabel = 'Share',
  newTabLabel = '(opens in a new tab)',
  onShareResult,
  onShareStart,
  recoveryLabel,
  targets,
  text,
  title,
  url,
  variant = 'inline',
  ...props
}: ShareLinksProps) => {
  const shareUrl = resolveLumenShareUrl(url)

  if (!shareUrl) return null

  const input: LumenShareInput = { text, title, url: shareUrl }

  return (
    // biome-ignore lint/a11y/useSemanticElements: a labelled group of links, not a form fieldset.
    <div
      {...props}
      aria-label={groupLabel(ariaLabel, label)}
      className={composeClassName('ui-share-links', className)}
      data-slot="share-links"
      data-variant={variant}
      role="group"
    >
      {/* biome-ignore lint/a11y/noRedundantRoles: Safari drops list semantics from lists styled with list-style: none. */}
      <ul className="ui-share-links__list" role="list">
        {copy && (
          <CopyLinkItem
            copiedLabel={copiedLabel}
            copyErrorLabel={copyErrorLabel}
            copyLabel={copyLabel}
            recoveryLabel={recoveryLabel}
            url={shareUrl}
          />
        )}
        {nativeShare && (
          <NativeShareItem
            input={input}
            label={nativeShareLabel}
            onShareResult={onShareResult}
            onShareStart={onShareStart}
          />
        )}
        {createLumenShareLinks(input, targets, labels).map(link => (
          <ShareLinkItem key={link.target} link={link} newTabLabel={newTabLabel} />
        ))}
      </ul>
    </div>
  )
}
