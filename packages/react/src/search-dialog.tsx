'use client'

import {
  createLumenSearchDialogController,
  type LumenSearchDialogController,
  type LumenSearchDialogLabelInput,
  type LumenSearchProvider,
  lumenSearchDialogTriggerClassName,
  lumenSearchDialogTriggerLabel,
  resolveLumenSearchDialogAttributes,
  resolveLumenSearchDialogIds,
  resolveLumenSearchDialogLabels,
  syncLumenSearchDialogTrigger
} from '@santi020k/lumen-core'
import { composeClassName } from '@santi020k/lumen-core/tokens'
import { type ComponentPropsWithoutRef, type ComponentPropsWithRef, useEffect, useMemo, useRef, useState } from 'react'

import { Dialog, DialogBody, DialogClose, DialogHeader, DialogTitle } from './dialog.js'
import { Button, Kbd, SearchField } from './editorial-controls.js'
import { Label } from './label.js'
import { composeRefs } from './primitive-surface.js'

export interface SearchDialogProps extends Omit<ComponentPropsWithoutRef<'dialog'>, 'children' | 'id' | 'open'> {
  /** Dialog id. A SearchDialogTrigger `target` names it. */
  id: string
  /** Overrides any of the default title, field, status, close and retry labels. */
  labels?: LumenSearchDialogLabelInput | undefined
  /**
   * Returns the results for a query; a newer query aborts the signal. Keep it stable, for example
   * with `useCallback`: a new function runs the open query again. Without it, the dialog
   * dispatches `ui:search-dialog-request`, which `bindLumenSearchDialog` answers.
   */
  search?: LumenSearchProvider | undefined
  /** Opens the dialog with Ctrl+K or Command+K outside text fields. */
  shortcut?: boolean | undefined
}

/**
 * A modal site search. The shared controller owns requests, the live status, result links and the
 * keyboard model; React owns only the open state, so focus returns to the trigger on close.
 */
export const SearchDialog = ({
  className,
  id,
  labels: labelInput,
  search,
  shortcut = true,
  ...props
}: SearchDialogProps) => {
  const [open, setOpen] = useState(false)
  const fieldRef = useRef<HTMLInputElement | null>(null)
  const searchRef = useRef(search)
  const controllerRef = useRef<LumenSearchDialogController | null>(null)
  const labels = resolveLumenSearchDialogLabels(labelInput)
  const ids = resolveLumenSearchDialogIds(id)

  useEffect(() => {
    searchRef.current = search

    controllerRef.current?.refresh()
  }, [search])

  useEffect(() => {
    const dialog = fieldRef.current?.closest('dialog')

    if (!dialog || dialog.id !== id) return

    const controller = createLumenSearchDialogController(dialog, {
      hide: () => {
        setOpen(false)
      },
      search: () => searchRef.current,
      show: () => {
        setOpen(true)
      }
    })

    controllerRef.current = controller

    return () => {
      controller.destroy()

      controllerRef.current = null
    }
  }, [id])

  return (
    <Dialog
      {...props}
      {...resolveLumenSearchDialogAttributes(id, labels, shortcut)}
      className={composeClassName('ui-search-dialog', className)}
      data-ui-owner="react"
      id={id}
      onOpenChange={setOpen}
      open={open}
    >
      <DialogHeader>
        <DialogTitle id={ids.title}>{labels.title}</DialogTitle>
        <DialogClose variant="outline">{labels.close}</DialogClose>
      </DialogHeader>
      <DialogBody className="ui-search-dialog__body">
        <Label htmlFor={ids.field}>{labels.field}</Label>
        <SearchField autoComplete="off" data-slot="search-dialog-field" id={ids.field} ref={fieldRef} />
        <p className="ui-search-dialog__status" data-slot="search-dialog-status" role="status" />
        <Button className="ui-search-dialog__retry" data-slot="search-dialog-retry" hidden variant="outline">
          {labels.retry}
        </Button>
        <ol className="ui-search-dialog__results" data-slot="search-dialog-results" />
      </DialogBody>
    </Dialog>
  )
}

export interface SearchDialogTriggerProps extends Omit<ComponentPropsWithRef<'a'>, 'href'> {
  /** Search page the link opens before the dialog is ready, without JavaScript, or on a modified click. */
  fallbackHref: string
  /** Visible text when the trigger has no children. */
  label?: string | undefined
  /** The `id` of the SearchDialog to open. */
  target: string
}

/** A link to the search page that opens its SearchDialog once the dialog is mounted. */
export const SearchDialogTrigger = ({
  children,
  className,
  fallbackHref,
  label,
  ref,
  target,
  ...props
}: SearchDialogTriggerProps) => {
  const linkRef = useRef<HTMLAnchorElement | null>(null)

  const setLinkRef = useMemo(() => composeRefs(linkRef, ref), [ref])

  // The dialog may mount before or after its trigger, so sync after every commit; it is idempotent.
  useEffect(() => {
    if (linkRef.current) syncLumenSearchDialogTrigger(linkRef.current)
  })

  return (
    <a
      {...props}
      className={composeClassName(lumenSearchDialogTriggerClassName, className)}
      data-slot="search-dialog-trigger"
      data-ui-search-dialog-trigger={target}
      href={fallbackHref}
      ref={setLinkRef}
    >
      <span className="ui-button__content">
        {children ?? <span>{label?.trim() || lumenSearchDialogTriggerLabel}</span>}
        <Kbd aria-hidden="true" className="ui-search-dialog-trigger__shortcut" data-slot="search-dialog-shortcut">
          Ctrl K
        </Kbd>
      </span>
    </a>
  )
}
