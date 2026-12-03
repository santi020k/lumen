/** SVG coordinate dimensions; CSS still controls the rendered chart width. */
export interface LumenChartSizeOptions {
  /** Coordinate height, at least 240; defaults to 240 for bar/line and 320 for range/combo. */
  height?: number | undefined
  /** Coordinate width, at least 240; defaults to 640. */
  width?: number | undefined
}

export interface LumenChartSize {
  height: number
  width: number
}

const dimension = (value: number | undefined, fallback: number): number =>
  value === undefined || !Number.isFinite(value) ? fallback : Math.max(240, value)

/**
 * Bar and line charts share a 640 × 240 coordinate frame. Finite dimensions clamp to 240;
 * missing and non-finite values use the family defaults. Range and combo retain a 320-unit height.
 */
export const resolveLumenChartSize = (
  options: LumenChartSizeOptions = {},
  defaults: LumenChartSizeOptions = {}
): LumenChartSize => ({
  height: dimension(options.height, dimension(defaults.height, 240)),
  width: dimension(options.width, dimension(defaults.width, 640))
})
