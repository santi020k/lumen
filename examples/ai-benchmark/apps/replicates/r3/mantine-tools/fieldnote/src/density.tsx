import { createContext, useContext } from 'react'
import type { MantineSpacing } from '@mantine/core'

export type Density = 'comfortable' | 'compact'

interface Spacing {
  section: MantineSpacing
  gap: MantineSpacing
  pad: MantineSpacing
  row: MantineSpacing
}

const spacing: Record<Density, Spacing> = {
  comfortable: { section: 'xl', gap: 'lg', pad: 'lg', row: 'md' },
  compact: { section: 'md', gap: 'sm', pad: 'sm', row: 4 }
}

const DensityContext = createContext<Density>('comfortable')

export const DensityProvider = DensityContext.Provider

export function useSpacing(): Spacing {
  return spacing[useContext(DensityContext)]
}
