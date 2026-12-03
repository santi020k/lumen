export enum LumenPopoverPlacement {
  BottomStart,
  BottomEnd,
  TopStart,
  TopEnd
}
export interface LumenPopoverBounds {
  width: number
  maxHeight: number
}

/** Native popup placement handles collision; these limits keep its scrollable content inside the window. */
export function lumenPopoverBounds(
  windowWidth: number,
  windowHeight: number,
  anchorY: number,
  anchorHeight: number
): LumenPopoverBounds {
  const width = Number.isFinite(windowWidth) && windowWidth > 0 ? windowWidth : 320
  const height = Number.isFinite(windowHeight) && windowHeight > 0 ? windowHeight : 480
  const validAnchor = Number.isFinite(anchorY) && Number.isFinite(anchorHeight) && anchorHeight >= 0
  const available = validAnchor ? Math.max(anchorY - 22, height - anchorY - anchorHeight - 22) : height - 32
  return { width: Math.min(288, Math.max(1, width - 32)), maxHeight: Math.max(1, Math.min(height - 32, available)) }
}
export function lumenPopoverAtTop(placement: LumenPopoverPlacement): boolean {
  return placement === LumenPopoverPlacement.TopStart || placement === LumenPopoverPlacement.TopEnd
}
export function lumenPopoverAtLeft(placement: LumenPopoverPlacement, rtl: boolean): boolean {
  const start = placement !== LumenPopoverPlacement.BottomEnd && placement !== LumenPopoverPlacement.TopEnd
  return start !== rtl
}
