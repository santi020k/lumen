import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { LumenStepItem, LumenStepLabels, LumenStepState, lumenStepsValid, lumenStepState, lumenStepDescription } from './Navigation'

/** Host-owned ordered progress; steps are informational rather than implicit navigation buttons. */
@Component
export struct LumenStepper {
  @Require @Prop label: string = ''
  @Prop items: LumenStepItem[] = []
  @Prop currentStep: number = 0
  @Prop vertical: boolean = false
  @Prop labels: LumenStepLabels = new LumenStepLabels()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder step(item: LumenStepItem, index: number) {
    Row({ space: LumenSpacing.sm }) {
      Stack() {
        Circle().width(28).height(28)
          .fill(lumenStepState(index, this.currentStep, this.items.length) === LumenStepState.Upcoming ? this.lumenTheme.colors.surfaceMuted : this.lumenTheme.colors.brandSolid)
        if (lumenStepState(index, this.currentStep, this.items.length) === LumenStepState.Complete) {
          LumenIcon({ name: LumenIconName.Check, iconSize: 14, tint: this.lumenTheme.colors.onBrand })
        } else {
          Text(String(index + 1))
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.xsSize)
            .fontColor(lumenStepState(index, this.currentStep, this.items.length) === LumenStepState.Current ? this.lumenTheme.colors.onBrand : this.lumenTheme.colors.inkSoft)
        }
      }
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
    }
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
