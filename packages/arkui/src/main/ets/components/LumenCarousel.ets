import { lumenNativeLabel } from './NativeLabel'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenAIStatus } from './LumenAIStatus'
import { LumenButton } from './LumenButton'
import { LumenButtonGroup } from './LumenButtonGroup'
import { LumenChip } from './LumenChip'
import { LumenText } from './LumenText'
import { LumenCarouselSlide, LumenCarouselState, LumenMediaState, lumenCarouselHeightValid, lumenCarouselPosition, lumenCarouselState, lumenCarouselTarget } from './Media'
import { LumenButtonIntent } from './Styles'

/** Stable-ID controlled paging. A rejected page request is restored after the native gesture. */
@Component
export struct LumenCarousel {
  @Require @Prop label: string = ''
  @Require @Prop @Watch('synchronize') slides: LumenCarouselSlide[] = []
  @Require @Prop @Watch('synchronize') index: number = 0
  @Prop isDisabled: boolean = false
  @Prop state: LumenMediaState = LumenMediaState.Ready
  @Prop viewportHeight: number = 200
  @Prop previousLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_previous'), 'Previous slide')
  @Prop nextLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_next'), 'Next slide')
  @Prop emptyLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_empty'), 'No slides')
  @Prop invalidLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_invalid'), 'Invalid carousel selection')
  @Prop loadingLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_loading'), 'Loading slides')
  @Prop errorLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_error'), 'Unable to load slides')
  @Require onIndexChange: (index: number) => void = (_index: number) => {}
  formatPosition: (slide: LumenCarouselSlide, index: number, count: number) => string = (slide: LumenCarouselSlide, index: number, count: number) => lumenCarouselPosition(slide, index, count, lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_carousel_position'), 'slide {index} of {count}'))
  @BuilderParam renderSlide: (slide: LumenCarouselSlide, index: number) => void = this.emptySlide
  private controller: SwiperController = new SwiperController()
  private syncTimer: number = -1
  private synchronizing: boolean = false
  @Builder emptySlide(_slide: LumenCarouselSlide, _index: number) {}
  aboutToDisappear(): void { clearTimeout(this.syncTimer) }
  synchronize(): void {
    clearTimeout(this.syncTimer)
    this.syncTimer = setTimeout(() => {
      if (!this.resolved().valid || this.state !== LumenMediaState.Ready) return
      this.synchronizing = true
      this.controller.changeIndex(this.index, false)
      this.synchronizing = false
    }, 0)
  }
  private resolved(): LumenCarouselState { return lumenCarouselState(this.slides, this.index, this.viewportHeight) }
  private disabled(): boolean { return this.isDisabled || this.state !== LumenMediaState.Ready || !this.resolved().valid }
  private positionLabel(): string { const slide = this.slides[this.index]; return slide === undefined ? '' : this.formatPosition(slide, this.index, this.slides.length) }
  private request(requested: number): void {
    const next = lumenCarouselTarget(this.resolved(), requested)
    if (!this.disabled() && !this.synchronizing && next >= 0) this.onIndexChange(next)
  }
  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label })
      if (this.state !== LumenMediaState.Ready) {
        LumenAIStatus({ text: this.state === LumenMediaState.Loading ? this.loadingLabel : this.errorLabel })
      } else if (!this.resolved().valid) {
        LumenText({ text: this.slides.length === 0 && lumenCarouselHeightValid(this.viewportHeight) ? this.emptyLabel : this.invalidLabel })
      } else {
        Swiper(this.controller) {
          ForEach(this.slides, (slide: LumenCarouselSlide, index: number) => {
            Column() { this.renderSlide(slide, index) }.width('100%').height('100%')
              .accessibilityLevel(index === this.index ? 'auto' : 'no-hide-descendants').enabled(index === this.index)
          }, (slide: LumenCarouselSlide) => slide.id)
        }.width('100%').height(this.viewportHeight)
          .index(this.index).loop(false).autoPlay(false).indicator(false).disableSwipe(this.disabled())
          .onChange((index: number) => { this.request(index) })
          .onAnimationEnd(() => { this.synchronize() })
        LumenAIStatus({ text: this.positionLabel() })
        LumenButtonGroup() {
          LumenButton({ label: this.previousLabel, intent: LumenButtonIntent.Secondary, isDisabled: this.disabled() || this.resolved().previous < 0, onPress: () => { this.request(this.resolved().previous) } })
          LumenButton({ label: this.nextLabel, intent: LumenButtonIntent.Secondary, isDisabled: this.disabled() || this.resolved().next < 0, onPress: () => { this.request(this.resolved().next) } })
        }
        Scroll() {
          Row({ space: LumenSpacing.xs }) {
            ForEach(this.slides, (slide: LumenCarouselSlide, index: number) => {
              LumenChip({ label: this.formatPosition(slide, index, this.slides.length), selected: index === this.index, isDisabled: this.disabled(), onPress: () => { this.request(index) } }).constraintSize({ minHeight: 44 })
            }, (slide: LumenCarouselSlide) => slide.id)
          }
        }.scrollable(ScrollDirection.Horizontal).width('100%')
      }
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
