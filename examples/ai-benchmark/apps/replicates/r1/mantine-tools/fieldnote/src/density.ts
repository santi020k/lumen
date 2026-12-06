import { createContext, useContext } from 'react'

export type Density = 'comfortable' | 'compact'

export interface DensityValues {
  density: Density
  gap: 'xs' | 'md' | 'xl'
  pad: 'xs' | 'sm' | 'md' | 'lg'
  rowSpacing: 'xs' | 'sm' | 'md'
}

export function densityValues(density: Density): DensityValues {
  return density === 'compact'
    ? { density, gap: 'xs', pad: 'xs', rowSpacing: 'xs' }
    : { density, gap: 'xl', pad: 'lg', rowSpacing: 'md' }
}

export const DensityContext = createContext<DensityValues>(densityValues('comfortable'))

export function useDensity(): DensityValues {
  return useContext(DensityContext)
}
