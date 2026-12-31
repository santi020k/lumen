import { encodeLumenQRModules } from './QRCodeEncoder'

export enum LumenQRCodeCorrection {
  Low = 'L',
  Medium = 'M',
  Quartile = 'Q',
  High = 'H'
}
export enum LumenQRCodeError {
  None,
  Empty,
  Capacity,
  Options
}
export interface LumenQRCodeMatrix {
  error: LumenQRCodeError
  modules: boolean[][]
  dimension: number
}
const failed = (error: LumenQRCodeError): LumenQRCodeMatrix => ({ error, modules: [], dimension: 0 })
const correctionIndex = (correction: LumenQRCodeCorrection): number => {
  switch (correction) {
    case LumenQRCodeCorrection.Low:
      return 0
    case LumenQRCodeCorrection.Medium:
      return 1
    case LumenQRCodeCorrection.Quartile:
      return 2
    case LumenQRCodeCorrection.High:
      return 3
    default:
      return -1
  }
}
/** The same UTF-16 input guard, fixed correction levels and 4–32 module quiet zone as other adapters. */
export const lumenQRCodeMatrix = (
  value: string,
  correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium,
  quietZone = 4,
  logo = false
): LumenQRCodeMatrix => {
  const level = correctionIndex(correction)
  if (level < 0 || !Number.isInteger(quietZone) || quietZone < 4 || quietZone > 32 || typeof value !== 'string')
    return failed(LumenQRCodeError.Options)
  if (value.length === 0) return failed(LumenQRCodeError.Empty)
  if (value.length > 7089) return failed(LumenQRCodeError.Capacity)
  try {
    const modules = encodeLumenQRModules(value, logo ? 3 : level, quietZone, logo ? 3 : 1)
    return { error: LumenQRCodeError.None, modules, dimension: modules.length }
  } catch {
    return failed(LumenQRCodeError.Capacity)
  }
}
/** One native Path, with crisp contiguous horizontal runs and a real white quiet zone. */
export const lumenQRCodePath = (modules: boolean[][]): string => {
  const paths: string[] = []
  for (let y = 0; y < modules.length; y++) {
    const row = modules[y]
    if (row === undefined) continue
    let x = 0
    while (x < row.length) {
      if (!row[x]) {
        x++
        continue
      }
      const start = x
      while (x < row.length && row[x]) x++
      paths.push(`M${start} ${y}h${x - start}v1h-${x - start}z`)
    }
  }
  return paths.join('')
}
export const lumenQRCodeSize = (size: number): number =>
  Number.isFinite(size) && size > 0 && size <= 4096 ? size : 160
