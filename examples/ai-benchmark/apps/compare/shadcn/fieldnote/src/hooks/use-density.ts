import { createContext, useContext } from 'react'

export type Density = 'comfortable' | 'compact'

export const DensityContext = createContext<Density>('comfortable')

export function useDensity(): Density {
  return useContext(DensityContext)
}
