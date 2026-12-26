import {
  type LumenQRCodeDrawingOptions as CoreDrawingOptions,
  createLumenQRCodeDrawing as drawLumenQRCode,
  type LumenQRCodeCorrection,
  type LumenQRCodeDrawing
} from '@santi020k/lumen-core/qr-code'
import { encode } from 'uqr'

export type {
  LumenQRCodeCorners,
  LumenQRCodeCorrection,
  LumenQRCodeDrawing,
  LumenQRCodeDrawingFill,
  LumenQRCodeDrawingGradient,
  LumenQRCodeGradient,
  LumenQRCodeShape
} from '@santi020k/lumen-core/qr-code'

export type LumenQRCodeResult =
  | { status: 'ready'; modules: readonly (readonly boolean[])[]; dimension: number }
  | { status: 'error'; reason: 'empty' | 'capacity' | 'options' }

const validQRCodeOptions = (correction: LumenQRCodeCorrection, quietZone: number): boolean =>
  Number.isInteger(quietZone) && quietZone >= 4 && quietZone <= 32 && ['L', 'M', 'Q', 'H'].includes(correction)

/** Offline UTF-8 QR encoding. Quiet zone is measured in modules, not pixels. */
export const encodeLumenQRCode = (
  value: string,
  correction: LumenQRCodeCorrection = 'M',
  quietZone = 4
): LumenQRCodeResult => {
  if (!validQRCodeOptions(correction, quietZone)) return { status: 'error', reason: 'options' }

  if (typeof value !== 'string') return { status: 'error', reason: 'options' }

  if (!value.length) return { status: 'error', reason: 'empty' }

  // Bound hostile inputs before invoking the encoder; QR numeric capacity is at most 7089 characters.
  if (value.length > 7089) return { status: 'error', reason: 'capacity' }

  try {
    const result = encode(value, { ecc: correction, boostEcc: false, border: quietZone })

    return { status: 'ready', modules: result.data, dimension: result.size }
  } catch {
    return { status: 'error', reason: 'capacity' }
  }
}

export const lumenQRCodePath = (modules: readonly (readonly boolean[])[]): string =>
  modules.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : []))).join('')

export interface LumenQRCodeDrawingOptions extends Omit<CoreDrawingOptions, 'correction' | 'quietZone'> {
  /**
   * Weakest error correction to accept. Defaults to `M`. The code uses a stronger level when that adds
   * no modules, and a logo raises it to `H`.
   */
  correction?: LumenQRCodeCorrection | undefined
  /** Light margin in modules, from 4 to 32. Other values are rejected. */
  quietZone?: number | undefined
}

export type LumenQRCodeDrawingResult =
  LumenQRCodeDrawing | { status: 'error'; reason: 'empty' | 'capacity' | 'options' }

/**
 * Draws a styled code with the shared Lumen QR model, so shapes, markers, colors, gradients and the
 * logo clearing match the web output unit for unit. Invalid styles fall back to their defaults, and
 * colors scanners can't read fall back to black on white. React Native draws the logo itself.
 */
export const createLumenQRCodeDrawing = (
  value: string,
  options: LumenQRCodeDrawingOptions = {}
): LumenQRCodeDrawingResult => {
  const { correction = 'M', quietZone = 4 } = options

  if (!validQRCodeOptions(correction, quietZone) || typeof value !== 'string') {
    return { status: 'error', reason: 'options' }
  }

  return drawLumenQRCode(value, { ...options, correction, quietZone })
}
