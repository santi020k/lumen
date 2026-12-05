import type { ReactElement } from 'react'
import { Platform, Text, type TextStyle } from 'react-native'

import type { LumenAnnouncement } from './utility-announcer-hook.js'

const visuallyHidden = {
  height: 1,
  opacity: 0,
  overflow: 'hidden',
  position: 'absolute',
  width: 1
} satisfies TextStyle

/**
 * The web side of `useLumenAnnouncer`: a polite and an assertive visually hidden live region that are always
 * present, so a message added to either is read. Every other announcement ends with a no-break space, so a
 * repeated message still changes the region and is read again. Renders nothing on native platforms.
 */
export const LumenAnnouncerRegion = ({
  announcement
}: {
  announcement: LumenAnnouncement | null
}): ReactElement | null => {
  if (Platform.OS !== 'web') return null

  const message = announcement ? `${announcement.message}${announcement.id % 2 === 0 ? '\u00a0' : ''}` : ''

  return (
    <>
      <Text accessibilityLiveRegion="polite" style={visuallyHidden}>
        {announcement?.politeness === 'polite' ? message : ''}
      </Text>
      <Text accessibilityLiveRegion="assertive" style={visuallyHidden}>
        {announcement?.politeness === 'assertive' ? message : ''}
      </Text>
    </>
  )
}
