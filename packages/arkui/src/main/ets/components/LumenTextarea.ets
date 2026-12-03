import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenDisabledOpacity, resolveLumenFieldError } from './Styles'
import { lumenTextareaDescription, lumenTextareaMinHeight, lumenTextareaSupportingText } from './Textarea'

/**
 * Multiline text entry with a visible label, supporting copy, and validation message.
 * Assistive technology reads the entered value, then the label and active message.
 */
@Component
export struct LumenTextarea {
  @Prop value: string = ''
  @Prop label: string = ''
  @Prop placeholder: string = ''
  @Prop description: string = ''
  @Prop lines: number = 4
  @Prop invalid: boolean = false
  @Prop errorMessage: string = ''
  @Prop isDisabled: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {
  }
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private fieldBorderColor(): string {
    if (resolveLumenFieldError(this.invalid, this.errorMessage)) {
      return this.lumenTheme.colors.danger
    }

    return this.focused ? this.lumenTheme.colors.brand : this.lumenTheme.colors.line
  }

  private supportingText(): string {
    return lumenTextareaSupportingText(this.description, this.errorMessage)
  }

  private supportingColor(): string {
    if (resolveLumenFieldError(false, this.errorMessage)) {
      return this.lumenTheme.colors.danger
    }

    return this.lumenTheme.colors.inkMuted
  }

  build() {
    Column({ space: LumenSpacing.xs }) {
      if (this.label.length > 0) {
        Text(this.label)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.mediumWeight)
          .fontColor(this.lumenTheme.colors.inkSoft)
          .accessibilityLevel('no')
      }

      TextArea({ text: this.value, placeholder: this.placeholder })
        .width('100%')
        .constraintSize({ minHeight: lumenTextareaMinHeight(this.lines) })
        .padding({
          left: LumenSpacing.md,
          right: LumenSpacing.md,
          top: LumenSpacing.md,
          bottom: LumenSpacing.md
        })
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.mdSize)
        .fontColor(this.lumenTheme.colors.ink)
        .placeholderColor(this.lumenTheme.colors.inkMuted)
        .placeholderFont({ family: this.lumenTheme.fontFamily })
        .caretColor(this.lumenTheme.colors.brand)
        .backgroundColor(this.lumenTheme.colors.surface)
        .borderRadius(LumenRadius.sm)
        .borderWidth(1)
        .borderColor(this.fieldBorderColor())
        .enabled(!this.isDisabled)
        .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
        .accessibilityDescription(lumenTextareaDescription(this.label, this.description, this.errorMessage))
        .onChange((value: string) => {
          this.onValueChange(value)
        })
        .onFocus(() => {
          this.focused = true
        })
        .onBlur(() => {
          this.focused = false
        })

      if (this.supportingText().length > 0) {
        Text(this.supportingText())
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize)
          .fontColor(this.supportingColor())
          .accessibilityLevel('no')
      }
    }
    .alignItems(HorizontalAlign.Start)
  }
}
