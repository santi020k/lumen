import type { LumenDotTone } from '@santi020k/lumen-core'
import {
  createDotRandom,
  type DotMask,
  type DotShapeDot,
  dotShapeMotion,
  gatherDotShape,
  moveDotShapeDot
} from '@santi020k/lumen-core/dot-model'
import {
  type ReactElement,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState
} from 'react'
import {
  type LayoutChangeEvent,
  PixelRatio,
  Platform,
  Text,
  type TextLayoutEvent,
  useWindowDimensions,
  View,
  type ViewProps
} from 'react-native'
import { Path, Svg, Text as SvgText, TSpan } from 'react-native-svg'

import { type LumenDotView, useLumenDotActivity, useLumenDotRootRef } from './dot-motion.js'
import { resolveLumenDotColors, resolveLumenDotLayerFrame, resolveLumenDotLayerScale } from './dot-recipes.js'
import {
  createLumenDotShapeGrid,
  drawLumenDotShape,
  hasLumenDotShapeInk,
  type LumenDotShapeGrid,
  type LumenDotShapeLayout,
  type LumenDotShapeSize,
  type LumenDotShapeStroke,
  layoutLumenDotShape,
  lumenDotShapeFlightSeconds,
  normalizeLumenDotShapeCount,
  parseLumenDotViewBox,
  resolveLumenDotShapeBleed,
  sampleLumenDotShapeGrid
} from './dot-shape-recipes.js'
import { resolveLumenHiddenSvgProps } from './hidden-svg.js'
import type { LumenViewRef } from './native-ref-types.js'
import { resolveLumenHeadingFontFamilyStyle } from './recipes.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { useLumenTheme } from './theme-context.js'

/** The part of a react-native-svg shape that answers for its outline. Its web build has none. */
interface LumenDotProbe {
  isPointInFill?: (point: { x: number; y: number }) => boolean | undefined
}

/** Milliseconds of native calls in one frame while a shape is read. */
const sampleBudget = 6

/** Frames, and then quarter seconds, to wait until the shape has been drawn once. */
const quickAttempts = 30
const slowAttempts = 10

interface LumenDotShapeSource extends LumenDotShapeSize {
  /** Changes with anything that changes the outline. */
  key: string
  /** Turns a point in the layout into the coordinates of the outline. */
  toProbe: (x: number, y: number) => { x: number; y: number }
}

interface LumenDotShapeReading {
  /** The newest outline that was read; it stays while the next one is read. */
  grid: LumenDotShapeGrid | undefined
  /** Whether this source can't be read, so its text or path shows instead. */
  isUnreadable: boolean
  /** Whether the grid belongs to an earlier source. */
  isWaiting: boolean
}

/** Reads the outline of the probe into a grid, a few milliseconds in each frame. */
const useLumenDotShapeGrid = (
  probeRef: RefObject<LumenDotProbe | null>,
  viewRef: RefObject<LumenDotView | null>,
  source: LumenDotShapeSource
): LumenDotShapeReading => {
  const [reading, setReading] = useState<{ grid: LumenDotShapeGrid; key: string }>()
  const [unreadableKey, setUnreadableKey] = useState<string>()
  const { height, key, toProbe, width } = source
  const isUnreadable = unreadableKey === key
  const isWaiting = reading?.key !== key && !isUnreadable && height > 0 && width > 0
  const isActive = useLumenDotActivity(viewRef, isWaiting)

  useEffect(() => {
    if (!isActive) return

    const grid = createLumenDotShapeGrid({ height, width })
    let attempts = 0
    let frame = 0
    let hasInk = false
    let timer: ReturnType<typeof setTimeout> | undefined

    const mask: DotMask = (x, y) => probeRef.current?.isPointInFill?.(toProbe(x, y)) === true

    const read = (): void => {
      if (!hasInk) {
        hasInk = hasLumenDotShapeInk(mask, grid)

        if (!hasInk) {
          attempts += 1

          if (attempts > quickAttempts + slowAttempts) setUnreadableKey(key)
          else if (attempts > quickAttempts) timer = setTimeout(step, 250)
          else frame = requestAnimationFrame(step)

          return
        }
      }

      const end = performance.now() + sampleBudget

      if (sampleLumenDotShapeGrid(grid, mask, () => performance.now() < end)) setReading({ grid, key })
      else frame = requestAnimationFrame(step)
    }

    const step = (): void => {
      if (typeof probeRef.current?.isPointInFill !== 'function') {
        setUnreadableKey(key)

        return
      }

      try {
        read()
      } catch {
        // An app built without the native module still shows the text or path.
        setUnreadableKey(key)
      }
    }

    frame = requestAnimationFrame(step)

    return () => {
      cancelAnimationFrame(frame)

      clearTimeout(timer)
    }
  }, [height, isActive, key, probeRef, toProbe, width])

  return { grid: isUnreadable ? undefined : reading?.grid, isUnreadable, isWaiting }
}

interface LumenDotShapeDrawing extends LumenDotShapeSize {
  diameter: number
  strokes: readonly LumenDotShapeStroke[]
}

/**
 * The dots themselves. A new value flies the same dots along curves, for under two seconds. That is
 * the only part of the dot components JavaScript draws frame by frame, so it lives in this leaf: the
 * paths change and nothing around them renders.
 */
const LumenDotShapeDots = ({
  color,
  isStill,
  layout,
  value
}: {
  color: string
  isStill: boolean
  layout: LumenDotShapeLayout
  value: string
}): ReactElement | null => {
  const [drawing, setDrawing] = useState<LumenDotShapeDrawing>()
  const [random] = useState(() => createDotRandom(11))
  const dotsRef = useRef<DotShapeDot[]>([])
  /** What the last frame showed; `age` is the number of seconds since its flight began. */
  const shownRef = useRef<{ age: number; diameter: number; value: string } | undefined>(undefined)

  // Before paint, because the text turns transparent in the same render.
  useLayoutEffect(() => {
    const { gap, height, points, width } = layout
    const dots = gatherDotShape(points, dotsRef.current, { height, width }, random)
    const diameter = 2 * gap * dotShapeMotion.radius
    const shown = shownRef.current
    const from = shown?.diameter ?? diameter
    // Dots still on their way from a wider shape must not be cut off.
    const reach = dotsRef.current.reduce((farthest, dot) => Math.max(farthest, dot.x), width)
    // Text can be laid out again while its dots fly; they then go on from where they are. Only a
    // resize after they have landed places them at once.
    const isFlight = !isStill && (shown?.value !== value || shown.age < lumenDotShapeFlightSeconds)
    let age = isFlight ? 0 : Number.POSITIVE_INFINITY
    let last: number | undefined
    let frame = 0

    dotsRef.current = dots

    const draw = (): void => {
      const time = performance.now()

      // A long pause, as in the background, must not make the dots jump.
      if (last !== undefined) age += Math.min(0.1, (time - last) / 1000)

      last = time

      for (const dot of dots) moveDotShapeDot(dot, age)

      const isMoving = age < lumenDotShapeFlightSeconds
      const drawnDiameter = from + (diameter - from) * Math.min(1, age * 2)

      shownRef.current = { age, diameter: drawnDiameter, value }

      setDrawing({ diameter: drawnDiameter, height, strokes: drawLumenDotShape(dots), width: isMoving ? reach : width })

      if (isMoving) frame = requestAnimationFrame(draw)
    }

    draw()

    return () => {
      cancelAnimationFrame(frame)
    }
  }, [isStill, layout, random, value])

  if (!drawing) return null

  const bleed = resolveLumenDotShapeBleed(layout)
  const box = { height: drawing.height + 2 * bleed, width: drawing.width + 2 * bleed, x: -bleed, y: -bleed }
  const { height, left, top, transform, viewBox, width } = resolveLumenDotLayerFrame(
    box,
    resolveLumenDotLayerScale([box], PixelRatio.get())
  )

  return (
    <Svg
      {...resolveLumenHiddenSvgProps(Platform.OS)}
      height={height}
      style={{ left, position: 'absolute', top, transform }}
      viewBox={viewBox}
      width={width}
    >
      {drawing.strokes.map(({ d, opacity }) => (
        <Path
          key={opacity}
          d={d}
          fill="none"
          stroke={color}
          strokeLinecap="round"
          strokeOpacity={opacity}
          strokeWidth={drawing.diameter}
        />
      ))}
    </Svg>
  )
}

interface LumenDotShapeBaseProps extends Omit<ViewProps, 'children'> {
  /** Exact number of dots, for example to show a count of people. Clamped to 40–5000. Defaults to what the size needs. */
  count?: number
  ref?: LumenViewRef
  /** Font size of the text, or height of the path. It grows with the system text size. */
  size?: number
  tone?: LumenDotTone
}

export interface LumenDotShapeTextProps extends LumenDotShapeBaseProps {
  /** Replaces what assistive technology reads. */
  label?: string
  path?: never
  /** One line of text to draw in dots, in the heading font. */
  text: string
  viewBox?: never
}

export interface LumenDotShapePathProps extends LumenDotShapeBaseProps {
  /** Names the shape. Without it the shape is decorative. */
  label?: string
  /** SVG path data to draw in dots. */
  path: string
  text?: never
  /** Coordinates of the path, as `min-x min-y width height`. Defaults to `0 0 24 24`. */
  viewBox?: string
}

export type LumenDotShapeProps = LumenDotShapePathProps | LumenDotShapeTextProps

/**
 * Text or one vector path drawn in dots. A new value sends the same dots to the new shape. The real
 * text or path shows until react-native-svg can tell where its outline is, and stays if it can't.
 */
export const LumenDotShape = ({
  count,
  label,
  path,
  ref,
  size = 64,
  style,
  text,
  tone = 'brand',
  viewBox = '0 0 24 24',
  ...props
}: LumenDotShapeProps): ReactElement => {
  const theme = useLumenTheme()
  const isReduced = useLumenReducedMotion()
  const { fontScale } = useWindowDimensions()
  const { attach, viewRef } = useLumenDotRootRef(ref)
  const probeRef = useRef<LumenDotProbe | null>(null)
  const [textSize, setTextSize] = useState({ height: 0, width: 0 })
  const [line, setLine] = useState<{ ascender: number; descender: number }>()
  const color = resolveLumenDotColors(theme.colors, tone).tone
  const fontSize = size * fontScale
  const lineHeight = Math.round(fontSize * 1.2)
  const { fontFamily } = resolveLumenHeadingFontFamilyStyle(theme, Platform.OS)
  const isText = text !== undefined
  const name = label?.trim()
  const [minX, minY, boxWidth, boxHeight] = useMemo(() => parseLumenDotViewBox(viewBox), [viewBox])
  const pathWidth = (fontSize * boxWidth) / boxHeight
  const height = isText ? textSize.height : fontSize
  const width = isText ? textSize.width : pathWidth
  const value = text ?? path ?? ''

  const source = useMemo((): LumenDotShapeSource => {
    const scale = isText ? 1 : boxHeight / fontSize

    return {
      height,
      key: JSON.stringify([
        isText,
        value,
        isText ? fontFamily : [minX, minY, boxWidth, boxHeight],
        fontSize,
        height,
        width
      ]),
      toProbe: (x, y) => (isText ? { x, y } : { x: minX + x * scale, y: minY + y * scale }),
      width
    }
  }, [boxHeight, boxWidth, fontFamily, fontSize, height, isText, minX, minY, value, width])

  const setProbe = useCallback((shape: LumenDotProbe | null): void => {
    probeRef.current = shape
  }, [])

  const { grid, isWaiting } = useLumenDotShapeGrid(probeRef, viewRef, source)

  const layout = useMemo(
    () => grid && layoutLumenDotShape(grid, fontSize, normalizeLumenDotShapeCount(count)),
    [count, fontSize, grid]
  )

  // The dots keep the last value until the next one is read, so nothing flies toward an old outline.
  const [drawnValue, setDrawnValue] = useState(value)

  if (!isWaiting && drawnValue !== value) setDrawnValue(value)

  const hasDots = layout !== undefined && layout.points.length > 0

  const handleTextLayout = (event: LayoutChangeEvent): void => {
    const next = event.nativeEvent.layout

    setTextSize(current =>
      current.height === next.height && current.width === next.width
        ? current
        : { height: next.height, width: next.width }
    )
  }

  const handleLines = (event: TextLayoutEvent): void => {
    const [first] = event.nativeEvent.lines

    if (first)
      setLine(current =>
        current?.ascender === first.ascender && current.descender === first.descender
          ? current
          : { ascender: first.ascender, descender: first.descender }
      )
  }

  const ascender = line?.ascender ?? fontSize * 0.95
  const descender = line?.descender ?? fontSize * 0.24
  const baseline = (lineHeight - ascender - descender) / 2 + ascender

  return (
    <View
      {...props}
      ref={attach}
      {...(!isText && {
        accessibilityElementsHidden: !name,
        accessibilityLabel: name,
        accessibilityRole: name ? 'image' : undefined,
        accessible: Boolean(name),
        'aria-hidden': !name,
        importantForAccessibility: name ? 'yes' : 'no-hide-descendants'
      })}
      style={[{ flexDirection: 'row' }, style]}
    >
      <View style={{ flexShrink: 1 }}>
        {isText ? (
          <>
            <Text
              accessibilityLabel={name}
              allowFontScaling={false}
              ellipsizeMode="clip"
              numberOfLines={1}
              onLayout={handleTextLayout}
              onTextLayout={handleLines}
              style={{
                // The dots replace the drawn letters, never the text that assistive technology reads.
                color: hasDots ? 'transparent' : color,
                fontFamily,
                fontSize,
                fontWeight: '700',
                includeFontPadding: false,
                lineHeight
              }}
            >
              {text}
            </Text>
            {isWaiting ? (
              <Svg
                {...resolveLumenHiddenSvgProps(Platform.OS)}
                height={height}
                key={source.key}
                style={{ left: 0, pointerEvents: 'none', position: 'absolute', top: 0 }}
                width={width}
              >
                <SvgText
                  fill="none"
                  fontSize={fontSize}
                  fontWeight="700"
                  x={0}
                  y={baseline}
                  {...(fontFamily !== undefined && { fontFamily })}
                >
                  <TSpan ref={setProbe}>{text}</TSpan>
                </SvgText>
              </Svg>
            ) : null}
          </>
        ) : (
          <View style={{ height: fontSize, width: pathWidth }}>
            {isWaiting || !hasDots ? (
              <Svg
                {...resolveLumenHiddenSvgProps(Platform.OS)}
                height={fontSize}
                key={source.key}
                viewBox={`${minX} ${minY} ${boxWidth} ${boxHeight}`}
                width={pathWidth}
              >
                <Path d={path} fill={hasDots ? 'none' : color} ref={setProbe} />
              </Svg>
            ) : null}
          </View>
        )}
        {hasDots ? (
          <View style={{ left: 0, pointerEvents: 'none', position: 'absolute', top: 0 }}>
            <LumenDotShapeDots color={color} isStill={isReduced} layout={layout} value={drawnValue} />
          </View>
        ) : null}
      </View>
    </View>
  )
}
