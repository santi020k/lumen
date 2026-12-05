import { createContext, useContext } from 'react'
import type { Density } from './theme'

export interface DensityContextValue {
  density: Density
  setDensity: (density: Density) => void
}

export const DensityContext = createContext<DensityContextValue>({
  density: 'comfortable',
  setDensity: () => undefined
})

export function useDensity(): DensityContextValue {
  return useContext(DensityContext)
}
