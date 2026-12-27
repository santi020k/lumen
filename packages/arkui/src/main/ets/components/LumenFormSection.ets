import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFormSectionLayout, lumenFormSectionGap, lumenFormSectionLayout } from './FormAppearance'
import { lumenFontScale } from './FormMetrics'

/** One part of a longer form: its title and description beside the fields from 640 vp, above them otherwise. */
@Component
export struct LumenFormSection {
  @Prop title: string = ''
  @Prop description: string = ''
  /** Hairline under the section. Turn it off for the last section, or before sticky actions. */
  @Prop divider: boolean = true
  @State private sectionWidth: number = 0
  @State private fontScale: number = 1
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  private layout(): LumenFormSectionLayout {
    return lumenFormSectionLayout(this.sectionWidth, this.fontScale)
  }

  build() {
    Flex({
      direction: this.layout().beside ? FlexDirection.Row : FlexDirection.Column,
      alignItems: ItemAlign.Start,
      space: { main: LengthMetrics.vp(this.layout().beside ? lumenFormSectionGap : LumenSpacing.lg) }
    }) {
      Column({ space: LumenSpacing.xs }) {
        Text(this.title)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.mdSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
        if (this.description.length > 0) {
          Text(this.description)
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize)
            .fontColor(this.lumenTheme.colors.inkSoft)
        }
      }
      .alignItems(HorizontalAlign.Start)
      .width(this.layout().beside ? this.layout().headerWidth : '100%')
      .flexShrink(0)

      Column({ space: LumenSpacing.lg }) {
        this.content()
      }
      .alignItems(HorizontalAlign.Start)
      .width('100%')
      .flexShrink(this.layout().beside ? 1 : 0)
    }
    .width('100%')
    .height('auto')
    .padding({ top: LumenSpacing.xl, bottom: LumenSpacing.xl })
    .borderWidth({ bottom: this.divider ? 1 : 0 })
    .borderColor(this.lumenTheme.colors.line)
    .onAreaChange((_oldArea: Area, area: Area) => {
      this.sectionWidth = Number(area.width)
      this.fontScale = lumenFontScale(this.getUIContext())
    })
  }
}
