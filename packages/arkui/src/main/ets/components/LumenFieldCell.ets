import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldRing, lumenFieldSetRing } from './FormAppearance'

/** Internal LumenFieldSet cell: an optional caption, the control and its message inside one ring. */
@Component
export struct LumenFieldCell {
  @Prop label: string = ''
  @Prop message: string = ''
  @Prop invalid: boolean = false
  @Prop messageIsError: boolean = false
  @Prop focused: boolean = false
  /** `no` when the control already carries this text for assistive technology. */
  @Prop textLevel: string = 'auto'
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  private ring(): LumenFieldRing {
    return lumenFieldSetRing(this.lumenTheme.colors, this.invalid, this.focused)
  }

  build() {
    Column() {
      if (this.label.length > 0) {
        Text(this.label)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize)
          .fontWeight(LumenTypography.mediumWeight)
          .fontColor(this.lumenTheme.colors.inkMuted)
          .padding({ left: LumenSpacing.md, right: LumenSpacing.md, top: LumenSpacing.sm })
          .accessibilityLevel(this.textLevel)
      }
      this.content()
      if (this.message.length > 0) {
        Text(this.message)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize)
          .fontColor(this.messageIsError ? this.lumenTheme.colors.danger : this.lumenTheme.colors.inkSoft)
          .padding({ left: LumenSpacing.md, right: LumenSpacing.md, bottom: LumenSpacing.sm })
          .accessibilityLevel(this.textLevel)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .padding(this.ring().inset)
    .borderWidth(this.ring().width)
    .borderColor(this.ring().color)
  }
}
