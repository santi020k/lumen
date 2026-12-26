import { type ComponentRef, useCallback, useEffect, useRef, useState } from 'react'
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, ScrollView } from 'react-native'

import { useLumenAiAnnouncement } from './ai-hooks.js'
import type { LumenCommandGroup } from './command-recipes.js'
import { resolveLumenRepeatedAnnouncement } from './workflow-recipes.js'

export interface LumenCommandRowExtent {
  bottom: number
  top: number
}

export interface LumenCommandViewport {
  height: number
  offset: number
}

/**
 * The vertical offset that shows a whole row plus `inset`, or null when it is already visible or the
 * measurements are unusable. A row taller than the viewport aligns to its top. Internal to the package.
 */
export const resolveLumenCommandScrollOffset = (
  row: LumenCommandRowExtent,
  viewport: LumenCommandViewport,
  inset = 0
): number | null => {
  const values = [row.top, row.bottom, viewport.height, viewport.offset, inset]

  if (!values.every(Number.isFinite) || viewport.height <= 0 || row.bottom < row.top) return null

  const top = Math.max(0, row.top - inset)
  const bottom = row.bottom + inset

  if (top < viewport.offset) return top

  if (bottom > viewport.offset + viewport.height) return Math.min(top, bottom - viewport.height)

  return null
}

const commandListFallbackHeight = 240

/** About a third of the window, so phones keep the 240pt list while tablets and landscape phones adapt. */
export const resolveLumenCommandListMaxHeight = (windowHeight: number): number => {
  if (!Number.isFinite(windowHeight) || windowHeight <= 0) return commandListFallbackHeight

  return Math.round(Math.min(480, Math.max(144, windowHeight * 0.3)))
}

interface CommandRowLayout {
  first: boolean
  groupId: string
  height: number
  y: number
}

export interface LumenCommandScroll {
  onGroupLayout: (groupId: string, event: LayoutChangeEvent) => void
  onRowLayout: (itemId: string, groupId: string, first: boolean, event: LayoutChangeEvent) => void
  onScroll: (event: NativeSyntheticEvent<NativeScrollEvent>) => void
  onViewportLayout: (event: LayoutChangeEvent) => void
  attach: (view: ComponentRef<typeof ScrollView> | null) => void
}

/**
 * Keeps the highlighted row of a grouped list fully visible. Rows report their own variable heights; a
 * group's first row also reveals its heading. A highlight whose row has not been laid out yet is revealed
 * when its layout arrives. Internal to the package.
 */
export const useLumenCommandScroll = (
  activeId: string | null,
  animated: boolean,
  inset: number,
  results: readonly LumenCommandGroup[] | null
): LumenCommandScroll => {
  const ref = useRef<ComponentRef<typeof ScrollView>>(null)
  const attach = useCallback((view: ComponentRef<typeof ScrollView> | null): void => {
    ref.current = view
  }, [])
  const groups = useRef(new Map<string, number>())
  const rows = useRef(new Map<string, CommandRowLayout>())
  const viewport = useRef<LumenCommandViewport>({ height: 0, offset: 0 })

  useEffect(() => {
    if (!results) {
      groups.current.clear()
      rows.current.clear()
      viewport.current = { height: 0, offset: 0 }

      return
    }

    const groupIds = new Set(results.map(group => group.id))
    const rowIds = new Set(results.flatMap(group => group.items.map(item => item.id)))

    for (const id of groups.current.keys()) if (!groupIds.has(id)) groups.current.delete(id)
    for (const id of rows.current.keys()) if (!rowIds.has(id)) rows.current.delete(id)
  }, [results])

  const reveal = useCallback((): void => {
    const row = activeId === null ? undefined : rows.current.get(activeId)
    const groupTop = row ? groups.current.get(row.groupId) : undefined

    if (!row || groupTop === undefined || viewport.current.height <= 0) return

    const extent = { bottom: groupTop + row.y + row.height, top: row.first ? groupTop : groupTop + row.y }
    const offset = resolveLumenCommandScrollOffset(extent, viewport.current, inset)

    if (offset === null) return

    viewport.current = { ...viewport.current, offset }

    ref.current?.scrollTo({ animated, y: offset })
  }, [activeId, animated, inset])

  useEffect(reveal, [reveal])

  return {
    onGroupLayout: (groupId, event) => {
      groups.current.set(groupId, event.nativeEvent.layout.y)

      if (activeId !== null && rows.current.get(activeId)?.groupId === groupId) reveal()
    },
    onRowLayout: (itemId, groupId, first, event) => {
      const { height, y } = event.nativeEvent.layout

      rows.current.set(itemId, { first, groupId, height, y })

      if (itemId === activeId) reveal()
    },
    onScroll: event => {
      viewport.current = { ...viewport.current, offset: event.nativeEvent.contentOffset.y }
    },
    onViewportLayout: event => {
      viewport.current = { ...viewport.current, height: event.nativeEvent.layout.height }

      reveal()
    },
    attach
  }
}

export interface LumenCommandAnnouncementSnapshot {
  active: string
  count: string
}

/**
 * One message per change: a new result count also names the highlight, while moving the highlight names
 * only the row. Opening, closing and unchanged snapshots stay silent. Internal to the package.
 */
export const resolveLumenCommandAnnouncement = (
  previous: LumenCommandAnnouncementSnapshot | null,
  next: LumenCommandAnnouncementSnapshot | null
): string | undefined => {
  if (!previous || !next) return undefined

  if (previous.count !== next.count) return [next.count, next.active].filter(Boolean).join(', ')

  if (previous.active !== next.active && next.active) return next.active

  return undefined
}

interface CommandAnnouncementTracking {
  message: string
  snapshot: LumenCommandAnnouncementSnapshot | null
}

const sameSnapshot = (
  first: LumenCommandAnnouncementSnapshot | null,
  second: LumenCommandAnnouncementSnapshot | null
): boolean => first?.active === second?.active && first?.count === second?.count

/**
 * Announces result count and highlight changes as a single polite message on iOS and Android. Pass `null`
 * while the palette is closed or showing a status. Returns the message for `LumenAiLiveRegion` on the web.
 */
export const useLumenCommandAnnouncement = (snapshot: LumenCommandAnnouncementSnapshot | null): string => {
  const [tracking, setTracking] = useState<CommandAnnouncementTracking>({ message: '', snapshot })

  if (!sameSnapshot(tracking.snapshot, snapshot)) {
    const message = resolveLumenCommandAnnouncement(tracking.snapshot, snapshot)

    setTracking({
      message: message === undefined ? tracking.message : resolveLumenRepeatedAnnouncement(tracking.message, message),
      snapshot
    })
  }

  useLumenAiAnnouncement(tracking.message)

  return tracking.message
}
