/** The window measurements that decide how a sheet lays out its content. */
export interface SheetWindowMetrics {
  fontScale: number
  height: number
  width: number
}

/**
 * Short windows, such as a phone in landscape, and accessibility text sizes of 2x or more leave too
 * little room to pin a sheet's heading and actions, so the whole sheet content scrolls instead.
 */
export const isSheetSpaceCompact = ({ fontScale, height }: Pick<SheetWindowMetrics, 'fontScale' | 'height'>): boolean =>
  fontScale >= 2 || height < 480

/** Adaptive sheets center a bounded dialog on windows at least 768 points wide and 480 points tall. */
export const isSheetCentered = (
  { height, width }: Pick<SheetWindowMetrics, 'height' | 'width'>,
  presentation: 'adaptive' | 'sheet'
): boolean => presentation === 'adaptive' && width >= 768 && height >= 480
