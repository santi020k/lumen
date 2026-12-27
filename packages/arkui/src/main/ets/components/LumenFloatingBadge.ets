import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius } from '../tokens/Tokens.generated'
import { lumenFloatingBadgeAccessibilityLevel, lumenFloatingBadgeDefaultMax, lumenFloatingBadgeText } from './DisplayModels'

/**
 * A count pill over the top-end corner of an anchor, cut out from the canvas by a 2vp ring. The corner mirrors in
 * right-to-left layouts. Decorative unless `label` names it, so put the count in the anchor's own accessible name.
 */
@Component
export struct LumenFloatingBadge {
  @Prop count: number = 0
  /** Counts above it read `max+`. */
  @Prop max: number = lumenFloatingBadgeDefaultMax
  @Prop showZero: boolean = false
  /** A localized name such as "3 unread messages" makes the badge an accessibility element. */
  @Prop label: string = ''
  /** Localizes the digits, for example with `Intl.NumberFormat`. */
  formatNumber: (value: number) => string = (value: number) => String(value)
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private text(): string | undefined {
    return lumenFloatingBadgeText(this.count, this.max, this.showZero, this.formatNumber)
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      this.content()
      if (this.text() !== undefined) {
        Row() {
          Text(this.text() ?? '')
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(11)
            .lineHeight(13)
            .fontWeight(800)
            .fontFeature('"tnum" 1')
            .fontColor(this.lumenTheme.colors.onDanger)
            .maxLines(1)
        }
        .justifyContent(FlexAlign.Center)
        .alignItems(VerticalAlign.Center)
        .constraintSize({ minWidth: 24, minHeight: 24 })
        .padding({ left: 9, right: 9, top: 3, bottom: 3 })
        .backgroundColor(this.lumenTheme.colors.danger)
        .border({ width: 2, color: this.lumenTheme.colors.canvas })
        .borderRadius(LumenRadius.full)
        .shadow(ShadowStyle.OUTER_DEFAULT_SM)
        .position({ top: LengthMetrics.vp(-8), end: LengthMetrics.vp(-8) })
        .hitTestBehavior(HitTestMode.None)
        .accessibilityGroup(true)
        .accessibilityText(this.label.trim())
        .accessibilityLevel(lumenFloatingBadgeAccessibilityLevel(this.label))
      }
    }
  }
}
