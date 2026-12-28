import type { ReactElement } from 'react'
import { Path, Svg } from 'react-native-svg'

// The Lucide `star` outline (ISC; see THIRD_PARTY_NOTICES.md). The generated icon draws it unfilled.
const starPath =
  'M11.525 2.295a.53.53 0 0 1 .95 0l2.31 4.679a2.123 2.123 0 0 0 1.595 1.16l5.166.756a.53.53 0 0 1 .294.904l-3.736 3.638a2.123 2.123 0 0 0-.611 1.878l.882 5.14a.53.53 0 0 1-.771.56l-4.618-2.428a2.122 2.122 0 0 0-1.973 0L6.396 21.01a.53.53 0 0 1-.77-.56l.881-5.139a2.122 2.122 0 0 0-.611-1.879L2.16 9.795a.53.53 0 0 1 .294-.906l5.165-.755a2.122 2.122 0 0 0 1.597-1.16z'

// The Lucide `heart` outline (ISC; see THIRD_PARTY_NOTICES.md), filled for the `hearts` rating.
const heartPath =
  'M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'

export interface LumenSolidStarGraphicProps {
  color: string
  size: number
}

const LumenSolidGraphic = ({ color, path, size }: LumenSolidStarGraphicProps & { path: string }): ReactElement => (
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
    <Path d={path} />
  </Svg>
)

/**
 * A solid star, filled and stroked in one color like web `.ui-rating__star svg`. Decorative: the
 * owning rating option carries the accessible name and state. Internal to the package.
 */
export const LumenSolidStarGraphic = ({ color, size }: LumenSolidStarGraphicProps): ReactElement => (
  <LumenSolidGraphic color={color} path={starPath} size={size} />
)

/** A solid heart for the `hearts` rating, drawn like the solid star. Internal to the package. */
export const LumenSolidHeartGraphic = ({ color, size }: LumenSolidStarGraphicProps): ReactElement => (
  <LumenSolidGraphic color={color} path={heartPath} size={size} />
)
