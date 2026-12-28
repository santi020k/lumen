import { createImageResponse } from '@santi020k/og/runtime'
import { createSharpRenderer } from '@santi020k/og/sharp'

import icon from '../assets/lumen-icon.svg?raw'

const renderer = createSharpRenderer({ renderSvg: () => icon })

export const GET = () =>
  createImageResponse(
    renderer,
    {},
    {
      width: 180,
      height: 180,
      cacheControl: 'public, max-age=0, must-revalidate'
    }
  )
