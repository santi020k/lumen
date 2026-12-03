import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenBadge } from './LumenBadge'

/** Readable section identity with independently accessible trailing actions. */
@Component
export struct LumenSectionHeader {
  @Require @Prop title: string = ''
  @Prop subtitle: string = ''
  @Prop count: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam actions: () => void = this.emptyContent

  build() {
    Row({ space: LumenSpacing.lg }) {
      Column({ space: LumenSpacing.xs }) {
        Text(this.title).fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xlSize).fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
        if (this.count.length > 0) {
          LumenBadge({ label: this.count })
        }
        if (this.subtitle.length > 0) {
          Text(this.subtitle).fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkMuted)
        }
      }
      .alignItems(HorizontalAlign.Start)
      .layoutWeight(1)
      Column() { this.actions() }.constraintSize({ maxWidth: '45%' })
    }
    .alignItems(VerticalAlign.Top)
    .width('100%')
  }
}
