'use client'

import {
  defineLumenScenes,
  type LumenMosaicImage,
  type LumenSceneName,
  type LumenSceneOptions,
  lumenMosaicColumns,
  lumenSceneAttributes,
  lumenSceneTags
} from '@santi020k/lumen-core/scenes'
import { createElement, type HTMLAttributes, type ReactNode, useEffect } from 'react'

type SceneProps = HTMLAttributes<HTMLElement> & LumenSceneOptions

function Scene({
  name,
  children,
  duration,
  sticky,
  from,
  to,
  snap,
  progress,
  velocity,
  storageKey,
  delay,
  className,
  ...rest
}: SceneProps & { name: LumenSceneName }) {
  useEffect(() => {
    defineLumenScenes([name])
  }, [name])
  return createElement(
    lumenSceneTags[name],
    {
      ...rest,
      class: className,
      ...lumenSceneAttributes({ duration, sticky, from, to, snap, progress, velocity, storageKey, delay })
    },
    children
  )
}

type Props = HTMLAttributes<HTMLElement>
export const ScrollScene = (props: Props & Pick<LumenSceneOptions, 'duration' | 'sticky'>) => (
  <Scene {...props} name="ScrollScene" />
)
export const ScrollShrink = (props: Props & Pick<LumenSceneOptions, 'from' | 'to'>) => (
  <Scene {...props} name="ScrollShrink" />
)
export const ScrollTimeline = (props: Props) => <Scene {...props} name="ScrollTimeline" />
export const MediaTransition = (props: Props) => <Scene {...props} name="MediaTransition" />
export const CurvedSection = (props: Props) => <Scene {...props} name="CurvedSection" />
export const Guidelines = (props: Props) => <Scene {...props} name="Guidelines" aria-hidden="true" inert />
export const IntroLoader = (props: Props & Pick<LumenSceneOptions, 'delay' | 'storageKey'>) => (
  <Scene {...props} name="IntroLoader" aria-hidden="true" inert />
)
export const HorizontalScroll = ({ children, ...props }: Props & Pick<LumenSceneOptions, 'snap' | 'progress'>) => (
  <Scene {...props} name="HorizontalScroll">
    <div>{children}</div>
  </Scene>
)
export const HoverPreview = ({ children, preview, ...props }: Props & { preview: ReactNode }) => (
  <Scene {...props} name="HoverPreview">
    {children}
    <div aria-hidden="true" inert>
      {preview}
    </div>
  </Scene>
)
export const ImageMosaic = ({
  images,
  ...props
}: Omit<Props, 'children'> & { images: readonly LumenMosaicImage[]; velocity?: boolean }) => (
  <Scene {...props} name="ImageMosaic">
    {lumenMosaicColumns(images).map(column => (
      <div key={column[0]?.src}>
        {[false, true].map(copy => (
          <div key={String(copy)} aria-hidden={copy || undefined}>
            {column.map(image => (
              <img key={image.src} src={image.src} alt={copy ? '' : (image.alt ?? '')} loading="lazy" />
            ))}
          </div>
        ))}
      </div>
    ))}
  </Scene>
)
