import type { ReactElement } from 'react'
import { View } from 'react-native'

import { resolveLumenCountPillStyle } from './count-pill-recipes.js'
import { LumenText } from './primitives.js'
import { useLumenTheme } from './theme-context.js'

export interface LumenCountPillProps {
  children: string
  /** Hides a count that repeats information already announced elsewhere. */
  decorative?: boolean
}

/** A count pill for section and column headers. Internal to the package. */
export const LumenCountPill = ({ children, decorative = false }: LumenCountPillProps): ReactElement => {
  const theme = useLumenTheme()
  const style = resolveLumenCountPillStyle(theme)

  return (
    <View
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no-hide-descendants' : 'auto'}
      style={style.container}
    >
      <LumenText style={style.label}>{children}</LumenText>
    </View>
  )
}
