import type { ReactElement } from 'react'
import { Path, Svg } from 'react-native-svg'

// The Lucide `star` outline (ISC; see THIRD_PARTY_NOTICES.md). The generated icon draws it unfilled.
const starPath =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'

export interface LumenSolidStarGraphicProps {
  color: string
  size: number
}

/**
 * A solid star, filled and stroked in one color like web `.ui-rating__star svg`. Decorative: the
 * owning rating option carries the accessible name and state. Internal to the package.
 */
export const LumenSolidStarGraphic = ({ color, size }: LumenSolidStarGraphicProps): ReactElement => (
  <Svg
    fill={color}
    focusable={false}
    height={size}
    stroke={color}
    strokeLinecap="round"
    strokeLinejoin="round"
    strokeWidth={2}
    viewBox="0 0 24 24"
    width={size}
  >
    <Path d={starPath} />
  </Svg>
)
