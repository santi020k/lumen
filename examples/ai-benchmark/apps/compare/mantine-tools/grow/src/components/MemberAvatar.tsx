import { Avatar, type MantineSize } from '@mantine/core'

// Filled colors whose shade-8 background keeps white initials above 4.5:1 contrast.
const AVATAR_COLORS = ['blue', 'indigo', 'violet', 'grape', 'pink', 'gray']

interface MemberAvatarProps {
  name: string
  size?: MantineSize
}

/** Decorative: the member's name is always shown as text next to it. */
export function MemberAvatar({ name, size = 'md' }: MemberAvatarProps) {
  return (
    <Avatar
      name={name}
      color="initials"
      allowedInitialsColors={AVATAR_COLORS}
      variant="filled"
      size={size}
      aria-hidden="true"
    />
  )
}
