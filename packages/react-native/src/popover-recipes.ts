export type LumenPopoverPlacement = 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'
export interface LumenPopoverAnchor {
  x: number
  y: number
  width: number
  height: number
}

/** Window-relative positioning; start/end follow layout direction, and the larger side wins when neither fits. */
export const resolveLumenPopoverPosition = ({
  anchor,
  windowWidth,
  windowHeight,
  contentHeight,
  placement = 'bottom-start',
  rtl = false,
  offset = 6,
  collisionPadding = 8
}: {
  anchor: LumenPopoverAnchor
  windowWidth: number
  windowHeight: number
  contentHeight: number
  placement?: LumenPopoverPlacement
  rtl?: boolean
  offset?: number
  collisionPadding?: number
}): { left: number; top: number; width: number; maxHeight: number } => {
  const width = Math.max(0, Math.min(288, windowWidth - 32))
  const above = Math.max(0, anchor.y - offset - collisionPadding)
  const below = Math.max(0, windowHeight - anchor.y - anchor.height - offset - collisionPadding)
  const prefersTop = placement.startsWith('top')
  const preferred = prefersTop ? above : below
  const other = prefersTop ? below : above
  const topSide = preferred >= contentHeight || preferred >= other ? prefersTop : !prefersTop
  const maxHeight = topSide ? above : below
  const alignRight = placement.endsWith('end') !== rtl
  const x = alignRight ? anchor.x + anchor.width - width : anchor.x
  const y = topSide ? anchor.y - offset - Math.min(contentHeight, maxHeight) : anchor.y + anchor.height + offset
  return {
    left: Math.max(collisionPadding, Math.min(x, windowWidth - width - collisionPadding)),
    top: Math.max(collisionPadding, Math.min(y, windowHeight - collisionPadding)),
    width,
    maxHeight
  }
}
