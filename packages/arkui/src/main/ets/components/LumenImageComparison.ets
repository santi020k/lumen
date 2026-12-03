import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenImageFit, LumenImageRadius } from './Display'
import { LumenImage } from './LumenImage'
import { LumenSlider } from './LumenSlider'
import { LumenText } from './LumenText'
import { LumenImageComparisonMode, lumenComparisonFraction, lumenMediaRatio } from './Media'
import { LumenTextVariant } from './Styles'

/** Controlled reveal, with an ordinary named native slider as the non-gesture input. */
@Component
export struct LumenImageComparison {
  @Require @Prop before: ResourceStr = ''
  @Require @Prop after: ResourceStr = ''
  @Require @Prop label: string = ''
  @Prop beforeLabel: string = 'Before'
  @Prop afterLabel: string = 'After'
  @Prop loadingLabel: string = 'Loading image'
  @Prop errorLabel: string = 'Image unavailable'
  @Prop value: number = 0.5
  @Prop imageAspectRatio: number = 16 / 9
  @Prop fit: LumenImageFit = LumenImageFit.Cover
  @Prop mode: LumenImageComparisonMode = LumenImageComparisonMode.Reveal
  @Prop isDisabled: boolean = false
  @State private viewportWidth: number = 1
  @Require onValueChange: (value: number) => void = (_value: number) => {}
  formatValue: (value: number) => string = (value: number) => `${Math.round(value * 100)}%`
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder beforeImage() {
    LumenImage({ source: this.before, label: this.beforeLabel, fit: this.fit, imageAspectRatio: lumenMediaRatio(this.imageAspectRatio), cornerRadius: LumenImageRadius.None, loadingLabel: this.loadingLabel, errorLabel: this.errorLabel })
  }
  @Builder afterImage() {
    LumenImage({ source: this.after, label: this.afterLabel, fit: this.fit, imageAspectRatio: lumenMediaRatio(this.imageAspectRatio), cornerRadius: LumenImageRadius.None, loadingLabel: this.loadingLabel, errorLabel: this.errorLabel })
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      if (this.mode === LumenImageComparisonMode.Before) { this.beforeImage() }
      else if (this.mode === LumenImageComparisonMode.After) { this.afterImage() }
      else if (this.mode === LumenImageComparisonMode.SideBySide) {
        Row({ space: LumenSpacing.sm }) {
          Column() { this.beforeImage(); LumenText({ text: this.beforeLabel, variant: LumenTextVariant.Caption }) }.layoutWeight(1)
          Column() { this.afterImage(); LumenText({ text: this.afterLabel, variant: LumenTextVariant.Caption }) }.layoutWeight(1)
        }.width('100%')
      } else {
        Stack({ alignContent: Alignment.TopStart }) {
          this.beforeImage()
          Row() {
            LumenImage({ source: this.after, label: this.afterLabel, fit: this.fit, imageAspectRatio: lumenMediaRatio(this.imageAspectRatio), cornerRadius: LumenImageRadius.None, loadingLabel: this.loadingLabel, errorLabel: this.errorLabel }).width(this.viewportWidth).flexShrink(0)
          }.width(this.viewportWidth * lumenComparisonFraction(this.value)).height('100%').clip(true)
          Row().width(2).height('100%').backgroundColor(this.lumenTheme.colors.line).position({ x: this.viewportWidth * lumenComparisonFraction(this.value), y: 0 }).accessibilityLevel('no')
        }.width('100%').aspectRatio(lumenMediaRatio(this.imageAspectRatio)).clip(true)
          .onAreaChange((_old: Area, area: Area) => { this.viewportWidth = Math.max(1, Number(area.width)) })
        Row() {
          LumenText({ text: this.afterLabel, variant: LumenTextVariant.Caption })
          Blank()
          LumenText({ text: this.beforeLabel, variant: LumenTextVariant.Caption })
        }.width('100%')
        LumenSlider({ label: this.label, value: lumenComparisonFraction(this.value), min: 0, max: 1, step: 0.01, isDisabled: this.isDisabled,
          formatValue: (value: number): string => `${this.afterLabel} ${this.formatValue(value)}`,
          onValueChange: (value: number) => { if (!this.isDisabled) this.onValueChange(lumenComparisonFraction(value)) } })
      }
    }.width('100%')
  }
}
