import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { lumenColorWithAlpha } from './Styles'
import { LumenStepItem, LumenStepLabels, LumenStepMarker, lumenStepMarker, LumenStepState, lumenStepsValid, lumenStepState, lumenStepDescription } from './Navigation'

/** Host-owned ordered progress; steps are informational rather than implicit navigation buttons. */
@Component
export struct LumenStepper {
  @Require @Prop label: string = ''
  @Prop items: LumenStepItem[] = []
  @Prop currentStep: number = 0
  @Prop vertical: boolean = false
  @Prop labels: LumenStepLabels = new LumenStepLabels()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private marker(index: number): LumenStepMarker {
    return lumenStepMarker(this.lumenTheme.colors, lumenStepState(index, this.currentStep, this.items.length))
  }

  @Builder step(item: LumenStepItem, index: number) {
    Row({ space: LumenSpacing.sm }) {
      Stack() {
        // The current marker's faint 3 vp brand ring sits outside the 28 vp marker without moving it.
        if (lumenStepState(index, this.currentStep, this.items.length) === LumenStepState.Current) {
          Circle().width(34).height(34).fill(lumenColorWithAlpha(this.lumenTheme.colors.brand, 0.1))
        }
        Circle().width(28).height(28)
          .fill(this.marker(index).fill)
          .stroke(this.marker(index).border)
          .strokeWidth(2)
        if (lumenStepState(index, this.currentStep, this.items.length) === LumenStepState.Complete) {
          LumenIcon({ name: LumenIconName.Check, iconSize: 14, tint: this.marker(index).foreground })
        } else {
          Text(String(index + 1))
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.xsSize)
            .fontColor(this.marker(index).foreground)
        }
      }
      .width(28)
      .height(28)
      .accessibilityLevel('no-hide-descendants')
      Column({ space: LumenSpacing.xs }) {
        Text(item.title)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
        if ((item.description ?? '').length > 0) {
          Text(item.description ?? '')
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.xsSize)
            .fontColor(this.lumenTheme.colors.inkSoft)
        }
      }
      .alignItems(HorizontalAlign.Start)
      // Long titles wrap inside the step instead of pushing past the marker's row.
      .flexShrink(1)
    }
    .alignItems(VerticalAlign.Top)
    // Match the horizontal step width in SwiftUI and Compose.
    .constraintSize({ maxWidth: this.vertical ? '100%' : 220 })
    .padding(LumenSpacing.sm)
    .accessibilityGroup(true)
    .accessibilityText(`${item.title}. ${lumenStepDescription(index, this.currentStep, this.items.length, this.labels)}. ${item.description ?? ''}`)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.ink)
      if (lumenStepsValid(this.items)) {
        if (this.vertical) {
          Column() {
            ForEach(this.items, (item: LumenStepItem, index: number) => { this.step(item, index) }, (item: LumenStepItem) => item.id)
          }.alignItems(HorizontalAlign.Start)
        } else {
          Scroll() {
            Row() {
              ForEach(this.items, (item: LumenStepItem, index: number) => { this.step(item, index) }, (item: LumenStepItem) => item.id)
            }
          }.scrollable(ScrollDirection.Horizontal).scrollBar(BarState.Auto).width('100%')
        }
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
