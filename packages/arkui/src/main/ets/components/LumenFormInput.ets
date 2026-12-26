import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldFrame, LumenFieldVariant, lumenFieldFrame } from './FormAppearance'
import { lumenFormEditable } from './FormControls'
import { LumenFieldInsideLabel } from './LumenFieldInsideLabel'
import { lumenDisabledOpacity, lumenFieldDescription } from './Styles'

/** Internal single native editor shared by advanced form controls. */
@Component
export struct LumenFormInput {
  @Prop value: string = ''
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop placeholder: string = ''
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop focusOnAppear: boolean = false
  @Prop readOnlyLabel: string = 'Read only'
  @Prop inputType: InputType = InputType.Normal
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelInside: boolean = false
  /** The surrounding element draws the frame and the focus state. */
  @Prop frameless: boolean = false
  @Prop horizontalInset: number = LumenSpacing.md
  onValueChange: (value: string) => void = (_value: string) => {}
  onInputFocus: () => void = () => {}
  onInputBlur: () => void = () => {}
  onSubmit: (value: string) => void = (_value: string) => {}
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private context(): string {
    const message = this.errorMessage.length > 0 ? this.errorMessage : this.description
    return lumenFieldDescription(this.label, this.readOnly ? `${this.readOnlyLabel}. ${message}` : message)
  }

  private frame(): LumenFieldFrame {
    return lumenFieldFrame(this.lumenTheme.colors, {
      variant: this.fieldVariant,
      frameless: this.frameless,
      labelInside: this.labelInside,
      invalid: this.errorMessage.length > 0,
      focused: this.focused,
      restBorder: this.lumenTheme.colors.inkMuted,
      minHeight: 44,
      horizontalPadding: this.horizontalInset,
      verticalPadding: LumenSpacing.md
    })
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      TextInput({ text: this.value, placeholder: this.placeholder })
        .type(this.inputType)
        .width('100%')
        .constraintSize({ minHeight: this.frame().minHeight })
        .padding({
          left: this.frame().horizontalPadding,
          right: this.frame().horizontalPadding,
          top: this.frame().topPadding,
          bottom: this.frame().bottomPadding
        })
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.mdSize)
        .fontColor(this.lumenTheme.colors.ink)
        .placeholderColor(this.lumenTheme.colors.inkMuted)
        .caretColor(this.lumenTheme.colors.brand)
        .backgroundColor(this.frame().background)
        .border({
          width: {
            top: this.frame().sideWidth,
            right: this.frame().sideWidth,
            bottom: this.frame().bottomWidth,
            left: this.frame().sideWidth
          },
          color: {
            top: this.frame().sideColor,
            right: this.frame().sideColor,
            bottom: this.frame().bottomColor,
            left: this.frame().sideColor
          }
        })
        .borderRadius(this.frame().radius)
        .enabled(!this.isDisabled)
        .enableKeyboardOnFocus(!this.readOnly)
        .defaultFocus(this.focusOnAppear)
        .onWillInsert(() => lumenFormEditable(this.isDisabled, this.readOnly))
        .onWillDelete(() => lumenFormEditable(this.isDisabled, this.readOnly))
        .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
        .accessibilityDescription(this.context())
        .onChange((value: string) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly) && value !== this.value) this.onValueChange(value)
        })
        .onFocus(() => {
          this.focused = true
          this.onInputFocus()
        })
        .onBlur(() => {
          this.focused = false
          this.onInputBlur()
        })
        .onSubmit(() => {
          if (lumenFormEditable(this.isDisabled, this.readOnly)) this.onSubmit(this.value)
        })
      if (this.labelInside) {
        LumenFieldInsideLabel({ label: this.label, inset: this.frame().sideWidth + this.frame().horizontalPadding,
          isDisabled: this.isDisabled })
      }
    }
    .width('100%')
  }
}
