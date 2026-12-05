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

export const IconReceipt = createIcon(
  <path d="M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-3-2-2 2-2-2-2 2-2-2-3 2m4-14h6m-6 4h6m-2 4h2" />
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

export const IconFilterOff = createIcon(
  <path d="M8 4h12v2.2a2 2 0 0 1-.6 1.4L15 12v3m-6-6v0L4.6 4.6M9 9l-4.4-3.4A2 2 0 0 1 4 4.2V4m5 5v10l6-2v-2M3 3l18 18" />
)
