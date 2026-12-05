import type { ReactNode, SVGProps } from 'react'

// No icon package is installed, so the few outline icons the app needs are inlined here.
interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'children'> {
  size?: number
}

function createIcon(paths: ReactNode) {
  return function Icon({ size = 18, ...props }: IconProps) {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        {paths}
      </svg>
    )
  }
}

export const IconDashboard = createIcon(
  <>
    <rect x="4" y="4" width="6" height="8" rx="1" />
    <rect x="4" y="16" width="6" height="4" rx="1" />
    <rect x="14" y="12" width="6" height="8" rx="1" />
    <rect x="14" y="4" width="6" height="4" rx="1" />
  </>
)

export const IconFolder = createIcon(
  <path d="M5 4h4l3 3h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2" />
)

export const IconSettings = createIcon(
  <>
    <path d="M10.3 4.3c.4-1.8 3-1.8 3.4 0a1.7 1.7 0 0 0 2.6 1.1c1.5-.9 3.3.8 2.4 2.4a1.7 1.7 0 0 0 1 2.5c1.8.4 1.8 3 0 3.4a1.7 1.7 0 0 0-1 2.6c.9 1.5-.9 3.3-2.4 2.4a1.7 1.7 0 0 0-2.6 1c-.4 1.8-3 1.8-3.4 0a1.7 1.7 0 0 0-2.6-1c-1.5.9-3.3-.9-2.4-2.4a1.7 1.7 0 0 0-1-2.6c-1.8-.4-1.8-3 0-3.4a1.7 1.7 0 0 0 1-2.6c-.9-1.5.9-3.3 2.4-2.4 1 .6 2.3.1 2.6-1.1" />
    <circle cx="12" cy="12" r="3" />
  </>
)

export const IconUsers = createIcon(
  <>
    <circle cx="9" cy="7" r="4" />
    <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-17.9a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9" />
  </>
)

export const IconUserPlus = createIcon(
  <>
    <circle cx="9" cy="7" r="4" />
    <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2m1-10h6m-3-3v6" />
  </>
)

export const IconKey = createIcon(
  <>
    <circle cx="8" cy="15" r="4" />
    <path d="m10.85 12.15 8.15-8.15m-3 3 2 2m-5 1 2 2" />
  </>
)

export const IconSun = createIcon(
  <>
    <circle cx="12" cy="12" r="4" />
    <path d="M3 12h1m8-9v1m8 8h1m-9 8v1M5.6 5.6l.7.7m12.1-.7-.7.7m0 11.4.7.7m-12.1-.7-.7.7" />
  </>
)

export const IconMoon = createIcon(<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9" />)

export const IconSearch = createIcon(
  <>
    <circle cx="10" cy="10" r="7" />
    <path d="m21 21-6-6" />
  </>
)

export const IconPlus = createIcon(<path d="M12 5v14m-7-7h14" />)

export const IconDots = createIcon(
  <>
    <circle cx="5" cy="12" r="1" />
    <circle cx="12" cy="12" r="1" />
    <circle cx="19" cy="12" r="1" />
  </>
)

export const IconPencil = createIcon(
  <path d="M4 20h4L18.5 9.5a2.8 2.8 0 0 0-4-4L4 16v4m9.5-13.5 4 4" />
)

export const IconTrash = createIcon(
  <path d="M4 7h16m-10 4v6m4-6v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3" />
)

export const IconAlertTriangle = createIcon(
  <>
    <path d="M10.2 3.9 2.4 17.5A2 2 0 0 0 4.2 20.5h15.6a2 2 0 0 0 1.8-3L13.8 3.9a2 2 0 0 0-3.6 0" />
    <path d="M12 9v4m0 4h.01" />
  </>
)

export const IconFilterOff = createIcon(
  <path d="M8 4h12v2.2a2 2 0 0 1-.6 1.4L15 12v3m-6-6v0L4.6 4.6M9 9l-4.4-3.4A2 2 0 0 1 4 4.2V4m5 5v10l6-2v-2M3 3l18 18" />
)

export const IconArrowUp = createIcon(<path d="M12 5v14m6-8-6-6-6 6" />)

export const IconArrowDown = createIcon(<path d="M12 5v14m6-6-6 6-6-6" />)

export const IconFolderPlus = createIcon(
  <>
    <path d="M12 19H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h4l3 3h7a2 2 0 0 1 2 2v3.5" />
    <path d="M16 19h6m-3-3v6" />
  </>
)
