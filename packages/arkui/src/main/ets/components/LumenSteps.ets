import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import {
  LumenStepsItem,
  LumenStepsLayout,
  LumenStepsRow,
  lumenStepsHasBody,
  lumenStepsRows,
  lumenStepsTitleLabel
} from './DisplayModels'

// Web `.ui-steps`: 28vp between steps, a 32vp marker 16 from the content, and a 2vp rail 6 from each marker.
const stepsGap = 28
const stepsMarker = 32
const stepsRailInset = 6
const stepsTitleLineHeight = 24

/**
 * Numbered instructions in order. Markers are hidden from assistive technology; each title announces its displayed
 * number through `formatTitle`, such as "4. Install", so a custom `start` is heard too. API 12 has no heading role,
 * so titles are separate focusable text elements. `renderBody` draws after the text `body`; leave `body` unset to
 * replace it with custom content.
 */
@Component
export struct LumenSteps {
  @Prop steps: LumenStepsItem[] = []
  /** The first number. Fractions round down; values beyond one million either way fall back to 1. */
  @Prop start: number = 1
  /** `Rail` joins consecutive markers with a line. */
  @Prop layout: LumenStepsLayout = LumenStepsLayout.List
  /** Names the list for assistive technology. */
  @Prop label: string = ''
  /** Localizes the announced title. */
  formatTitle: (stepNumber: number, title: string) => string = lumenStepsTitleLabel
  /** Localizes the visible marker digits. */
  formatNumber: (value: number) => string = (value: number) => String(value)
  @Builder emptyBody(_step: LumenStepsItem, _index: number) {}
  @BuilderParam renderBody: (step: LumenStepsItem, index: number) => void = this.emptyBody
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column() {
      ForEach(lumenStepsRows(this.steps, this.start), (row: LumenStepsRow) => {
        Row({ space: LumenSpacing.lg }) {
          Column() {
            Row() {
              Text(this.formatNumber(row.number))
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.smSize)
                .fontWeight(700)
                .fontFeature('"tnum" 1')
                .fontColor(this.lumenTheme.colors.brand)
                .maxLines(1)
            }
            .justifyContent(FlexAlign.Center)
            .constraintSize({ minWidth: stepsMarker, minHeight: stepsMarker })
            .padding({ left: 6, right: 6 })
            .backgroundColor(this.lumenTheme.colors.surface)
            .border({ width: 1, color: this.lumenTheme.colors.line })
            .borderRadius(LumenRadius.full)
            if (this.layout === LumenStepsLayout.Rail && !row.last) {
              Column()
                .width(2)
                .layoutWeight(1)
                .margin({ top: stepsRailInset, bottom: stepsRailInset })
                .backgroundColor(this.lumenTheme.colors.line)
                .borderRadius(LumenRadius.full)
            }
          }
          .alignSelf(ItemAlign.Stretch)
          .accessibilityLevel('no-hide-descendants')

          Column({ space: LumenSpacing.sm }) {
            Text(row.step.title)
              .fontFamily(this.lumenTheme.headingFamily)
              .fontSize(LumenTypography.mdSize)
              .lineHeight(stepsTitleLineHeight)
              .fontWeight(LumenTypography.semiboldWeight)
              .fontColor(this.lumenTheme.colors.ink)
              .accessibilityText(this.formatTitle(row.number, row.step.title))
              .accessibilityLevel('yes')
            if (lumenStepsHasBody(row.step)) {
              Text(row.step.body ?? '')
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(15)
                .lineHeight(24)
                .fontColor(this.lumenTheme.colors.inkSoft)
            }
            this.renderBody(row.step, row.index)
          }
          .layoutWeight(1)
          .alignItems(HorizontalAlign.Start)
          .padding({ top: (stepsMarker - stepsTitleLineHeight) / 2, bottom: row.last ? 0 : stepsGap })
        }
        .width('100%')
        .alignItems(VerticalAlign.Top)
      }, (row: LumenStepsRow) => row.key)
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .accessibilityGroup(false)
    .accessibilityText(this.label.trim())
    .accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'auto')
  }
}
