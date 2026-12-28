'use client'

import './workspace-panels.css'

import { Button, ScrollArea, useResizable, WorkspacePanel } from '@santi020k/lumen-react'
import { type ReactNode, useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'

export interface WorkspacePanelsProps {
  /** Use a different key for each workspace and account. Omit for an in-memory layout. */
  storageKey?: string
  primary: ReactNode
  secondary: ReactNode
  primaryTitle: string
  secondaryTitle: string
  labels: { hide: string; show: string; resize: string; reset: string }
}

const initial = { width: 60, collapsed: false }

function readLayout(key: string | undefined) {
  if (!key) return initial
  try {
    const raw = localStorage.getItem(key)
    if (!raw || raw.length > 128) return initial
    const value: unknown = JSON.parse(raw)
    if (
      value &&
      typeof value === 'object' &&
      'width' in value &&
      'collapsed' in value &&
      typeof value.width === 'number' &&
      value.width >= 25 &&
      value.width <= 75 &&
      typeof value.collapsed === 'boolean'
    ) {
      return { width: value.width, collapsed: value.collapsed }
    }
  } catch {
    // Storage can be disabled or hold a layout from an older version.
  }
  return initial
}

const subscribe = () => () => undefined
const client = () => true
const server = () => false

function PanelLayout({ storageKey, primary, secondary, primaryTitle, secondaryTitle, labels }: WorkspacePanelsProps) {
  const id = useId()
  const hydrated = useSyncExternalStore(subscribe, client, server)
  const [preference, setLayout] = useState(() => readLayout(storageKey))
  const layout = hydrated ? preference : undefined

  const split = useResizable({
    defaultSizes: [layout?.width ?? initial.width, 100 - (layout?.width ?? initial.width)],
    minSize: 25,
    maxSize: 75,
    panelCount: 2,
    resetOnDoubleClick: false
  })
  const width = split.sizes[0] ?? initial.width
  const { collapsed } = layout ?? initial

  const pending = useRef<(() => void) | undefined>(undefined)
  useEffect(() => {
    const flush = () => pending.current?.()
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [])

  useEffect(() => {
    if (!storageKey || !layout) return
    const save = () => {
      pending.current = undefined
      try {
        localStorage.setItem(storageKey, JSON.stringify({ width, collapsed }))
      } catch {
        // The in-memory layout still works if storage is full.
      }
    }
    pending.current = save
    const timer = window.setTimeout(save, 150)
    return () => {
      window.clearTimeout(timer)
    }
  }, [storageKey, width, collapsed, layout])

  function reset() {
    split.resizePair(0, initial.width)
    setLayout(initial)
  }

  return (
    <div className="workspace-panels">
      <div className="workspace-panels-actions">
        <Button
          type="button"
          variant="secondary"
          aria-expanded={!collapsed}
          aria-controls={id}
          onClick={() => {
            setLayout({ width, collapsed: !collapsed })
          }}
        >
          {collapsed ? labels.show : labels.hide}
        </Button>
        <Button type="button" variant="ghost" onClick={reset}>
          {labels.reset}
        </Button>
      </div>
      <div {...split.rootProps} data-collapsed={collapsed}>
        <ScrollArea
          {...split.getPanelProps(0)}
          role="group"
          tabIndex={0}
          aria-label={primaryTitle}
          id={`${id}-primary`}
        >
          <WorkspacePanel title={primaryTitle} padded>
            {primary}
          </WorkspacePanel>
        </ScrollArea>
        <button
          {...split.getHandleProps(0, {
            'aria-controls': `${id}-primary`,
            'aria-label': labels.resize,
            onDoubleClick: reset
          })}
          type="button"
          hidden={collapsed}
        />
        <ScrollArea
          {...split.getPanelProps(1)}
          role="group"
          tabIndex={0}
          aria-label={secondaryTitle}
          id={id}
          hidden={collapsed}
        >
          <WorkspacePanel title={secondaryTitle} padded>
            {secondary}
          </WorkspacePanel>
        </ScrollArea>
      </div>
    </div>
  )
}

export const WorkspacePanels = (props: WorkspacePanelsProps) => <PanelLayout key={props.storageKey} {...props} />
