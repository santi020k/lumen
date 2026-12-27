import { type ComponentRef, type ReactElement, type ReactNode, useEffect, useRef, useState } from 'react'
import {
  I18nManager,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  ScrollView,
  View,
  type ViewProps
} from 'react-native'
import { type LumenCarouselSlide, lumenCarouselTarget, resolveLumenCarousel } from './carousel-recipes.js'
import { LumenStaticIconButton } from './icon-primitives.js'
import { nativeLabels } from './native-labels.generated.js'
import { nativeLanguage } from './native-language.js'
import { LumenText } from './primitives.js'
import { useLumenRadioKeyboard } from './radio-keyboard.js'
import { useLumenReducedMotion } from './reduced-motion.js'
import { LumenChevronLeftIconGraphic } from './static-icons/chevron-left.generated.js'
import { LumenChevronRightIconGraphic } from './static-icons/chevron-right.generated.js'
import { useLumenTheme } from './theme-context.js'
import { lumenControlMetrics } from './tokens.generated.js'

export interface LumenCarouselLabels {
  previous: string
  next: string
  empty: string
  invalid: string
  loading: string
  error: string
  position: (slide: LumenCarouselSlide, index: number, count: number) => string
}
export interface LumenCarouselProps extends Omit<ViewProps, 'children'> {
  label: string
  slides: readonly LumenCarouselSlide[]
  index: number
  onIndexChange: (index: number) => void
  renderSlide: (slide: LumenCarouselSlide, index: number) => ReactNode
  height?: number
  disabled?: boolean
  status?: 'ready' | 'loading' | 'error'
  locale?: string
  labels?: Partial<LumenCarouselLabels>
}

// Each indicator keeps a 44pt target around a compact dot; the current slide stretches into a pill.
const carouselDotTarget = 44
const carouselDotSize = 8
const carouselActiveDotWidth = 20
// Web `.ui-carousel footer` spaces its actions 0.375rem apart.
const carouselActionGap = 6

const defaults = (lang: 'en' | 'es'): LumenCarouselLabels => ({
  previous: nativeLabels.carousel_previous[lang],
  next: nativeLabels.carousel_next[lang],
  empty: nativeLabels.carousel_empty[lang],
  invalid: nativeLabels.carousel_invalid[lang],
  loading: nativeLabels.carousel_loading[lang],
  error: nativeLabels.carousel_error[lang],
  position: (slide, index, count) => {
    const suffix = nativeLabels.carousel_position[lang]
      .replaceAll('{index}', String(index + 1))
      .replaceAll('{count}', String(count))
    return `${slide.label}, ${suffix}`
  }
})

export const LumenCarousel = ({
  label,
  slides,
  index,
  onIndexChange,
  renderSlide,
  height = 200,
  disabled = false,
  status = 'ready',
  locale,
  labels,
  style,
  ...props
}: LumenCarouselProps): ReactElement => {
  const theme = useLumenTheme()
  const text = { ...defaults(nativeLanguage(locale)), ...labels }
  const state = resolveLumenCarousel(slides, index)
  const [width, setWidth] = useState(0)
  const [settled, setSettled] = useState(0)
  const viewportRef = useRef<ComponentRef<typeof ScrollView>>(null)
  const validHeight = Number.isFinite(height) && height > 0 && height <= 4096
  const ready = state.status === 'ready' && status === 'ready' && validHeight
  const validSlides = ready ? slides : []
  const ids = JSON.stringify(validSlides.map(slide => slide.id))
  // Right-to-left layouts mirror the row, so previous sits on the right and its chevron points right.
  const rtl = I18nManager.isRTL

  const reduced = useLumenReducedMotion()
  const previous = useRef({ ids, index, ready, settled, width })
  const paging = useRef(false)

  // Animate only a changed index. Initial positioning, new data, resizing and corrections after
  // a swipe all need to align with the selected page immediately.
  useEffect(() => {
    const last = previous.current

    previous.current = { ids, index, ready, settled, width }
    paging.current =
      ready &&
      width > 0 &&
      last.ready &&
      !disabled &&
      !reduced &&
      last.width === width &&
      last.ids === ids &&
      last.settled === settled &&
      last.index !== index

    if (ready && width > 0) viewportRef.current?.scrollTo({ x: index * width, animated: paging.current })
  }, [disabled, ids, index, ready, reduced, settled, width])

  const navigate = (requested: number): void => {
    if (disabled || !ready) return

    const target = lumenCarouselTarget(state, requested)

    if (target !== null) onIndexChange(target)
  }

  const onLayout = (event: LayoutChangeEvent): void => {
    const next = event.nativeEvent.layout.width

    if (Number.isFinite(next) && next > 0) setWidth(next)
  }

  const finishSwipe = (event: NativeSyntheticEvent<NativeScrollEvent>): void => {
    // A scroll requested by the host is already committed. Its momentum callback must never
    // propose an old page if a second navigation interrupted the first one.
    if (width <= 0 || paging.current) return

    navigate(Math.round(event.nativeEvent.contentOffset.x / width))

    setSettled(current => current + 1)
  }

  const message = (): string | null => {
    if (status !== 'ready') return text[status]

    if (!validHeight) return text.invalid

    return state.status === 'ready' ? null : text[state.status]
  }

  const announcement = message()
  const radioKeys = useLumenRadioKeyboard(
    validSlides.map(() => disabled),
    navigate
  )

  return (
    <View {...props} style={[{ gap: theme.spacing.sm }, style]} accessibilityLabel={label}>
      {announcement === null ? (
        <>
          <ScrollView
            ref={viewportRef}
            horizontal
            pagingEnabled
            scrollEnabled={!disabled}
            showsHorizontalScrollIndicator={false}
            onLayout={onLayout}
            onMomentumScrollEnd={finishSwipe}
            onScrollBeginDrag={() => {
              paging.current = false
            }}
            onScrollEndDrag={event => {
              if (!event.nativeEvent.velocity?.x) finishSwipe(event)
            }}
            style={{ height }}
          >
            {slides.map((slide, slideIndex) => (
              <View
                key={slide.id}
                ref={instance => {
                  if (Platform.OS === 'web' && typeof HTMLElement !== 'undefined' && instance instanceof HTMLElement) {
                    instance.inert = slideIndex !== index
                  }
                }}
                aria-hidden={slideIndex !== index}
                style={{ width, height }}
                accessibilityLabel={text.position(slide, slideIndex, slides.length)}
                accessibilityElementsHidden={slideIndex !== index}
                importantForAccessibility={slideIndex === index ? 'auto' : 'no-hide-descendants'}
              >
                {renderSlide(slide, slideIndex)}
              </View>
            ))}
          </ScrollView>
          {/* Web carousel footer: outline previous and next actions at the end of the row. The slide
              indicators stay a keyboard radio group, drawn as compact dots with full touch targets. */}
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: theme.spacing.sm }}>
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel={label}
              style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', minWidth: 0 }}
            >
              {slides.map((slide, slideIndex) => {
                const current = slideIndex === index

                return (
                  <Pressable
                    key={slide.id}
                    ref={instance => {
                      radioKeys.setRef(slideIndex, instance)
                    }}
                    onKeyDown={event => {
                      radioKeys.onKeyDown(slideIndex, event)
                    }}
                    accessibilityRole="radio"
                    accessibilityLabel={text.position(slide, slideIndex, slides.length)}
                    aria-checked={current}
                    aria-selected={current}
                    aria-disabled={disabled}
                    accessibilityState={{ checked: current, selected: current, disabled }}
                    disabled={disabled}
                    onPress={() => {
                      navigate(slideIndex)
                    }}
                    style={{
                      alignItems: 'center',
                      justifyContent: 'center',
                      minHeight: carouselDotTarget,
                      minWidth: carouselDotTarget,
                      opacity: disabled ? lumenControlMetrics.disabledOpacity : 1
                    }}
                  >
                    <View
                      style={{
                        backgroundColor: current ? theme.colors.brand : theme.colors.line,
                        borderRadius: theme.radii.full,
                        height: carouselDotSize,
                        width: current ? carouselActiveDotWidth : carouselDotSize
                      }}
                    />
                  </Pressable>
                )
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: carouselActionGap }}>
              <LumenStaticIconButton
                icon={rtl ? LumenChevronRightIconGraphic : LumenChevronLeftIconGraphic}
                intent="outline"
                label={text.previous}
                disabled={disabled || index === 0}
                onPress={() => {
                  navigate(index - 1)
                }}
              />
              <LumenStaticIconButton
                icon={rtl ? LumenChevronLeftIconGraphic : LumenChevronRightIconGraphic}
                intent="outline"
                label={text.next}
                disabled={disabled || index === slides.length - 1}
                onPress={() => {
                  navigate(index + 1)
                }}
              />
            </View>
          </View>
        </>
      ) : (
        <LumenText accessibilityRole="alert">{announcement}</LumenText>
      )}
    </View>
  )
}
