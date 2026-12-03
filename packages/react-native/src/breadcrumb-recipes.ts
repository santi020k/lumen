/** Measured widths for a breadcrumb trail, in points. */
export interface LumenBreadcrumbLayoutInput {
  /** Width available to the trail. */
  available: number
  /** Natural width of each crumb, root first and the current location last. */
  itemWidths: readonly number[]
  /** Width of the "…" item that stands in for collapsed crumbs. */
  overflowWidth: number
  /** Width of one separator, including its margins. */
  separatorWidth: number
}

export interface LumenBreadcrumbLayout {
  /** Collapsed crumbs as a half-open `[start, end)` index range, or `null` when every crumb shows. */
  hidden: readonly [number, number] | null
  /** True only when even the shortest collapsed trail is too wide, so the current crumb tail-truncates. */
  truncateCurrent: boolean
}

// Measured layout widths are fractional; a small tolerance keeps an exact fit from collapsing.
const fitTolerance = 0.5

const validWidth = (value: number): number => (Number.isFinite(value) && value > 0 ? value : 0)

const trailWidth = (widths: readonly number[], separatorWidth: number): number =>
  widths.reduce((sum, width) => sum + validWidth(width), 0) + Math.max(0, widths.length - 1) * separatorWidth

/**
 * Fits a breadcrumb trail into the available width without clipping the current location mid-word. The
 * current crumb always stays visible. When the full trail is too wide, crumbs after the root
 * collapse into one "…" item, starting next to the root so the crumbs nearest the current location stay
 * visible. Only when the root, the "…" item and the current crumb still do not fit does the current
 * crumb tail-truncate. If retaining the root would leave less than 44 points for the current crumb,
 * the root joins the hidden ancestors instead.
 */
export const resolveLumenBreadcrumbLayout = ({
  available,
  itemWidths,
  overflowWidth,
  separatorWidth
}: LumenBreadcrumbLayoutInput): LumenBreadcrumbLayout => {
  const count = itemWidths.length
  const room = validWidth(available) + fitTolerance
  const separator = validWidth(separatorWidth)

  if (count === 0 || trailWidth(itemWidths, separator) <= room) return { hidden: null, truncateCurrent: false }

  if (count === 1) return { hidden: null, truncateCurrent: true }

  const minimumCurrentWidth = Math.min(44, validWidth(itemWidths[count - 1] ?? 0))
  const rootWidth = validWidth(itemWidths[0] ?? 0)
  const fixedWidth = rootWidth + separator + (count > 2 ? validWidth(overflowWidth) + separator : 0)

  if (fixedWidth + minimumCurrentWidth > room) {
    return {
      hidden: [0, count - 1],
      truncateCurrent: validWidth(overflowWidth) + separator + validWidth(itemWidths[count - 1] ?? 0) > room
    }
  }

  // Two crumbs can stay visible when the root leaves usable room for the current location.
  if (count === 2) return { hidden: null, truncateCurrent: true }

  const first = itemWidths.slice(0, 1)

  for (let end = 2; end < count; end++) {
    const visible = [...first, overflowWidth, ...itemWidths.slice(end)]

    if (trailWidth(visible, separator) <= room) return { hidden: [1, end], truncateCurrent: false }
  }

  return { hidden: [1, count - 1], truncateCurrent: true }
}
