import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFormEditable } from './FormControls'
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

  build() {
    TextInput({ text: this.value, placeholder: this.placeholder })
      .type(this.inputType)
      .width('100%')
      .constraintSize({ minHeight: 44 })
      .padding(LumenSpacing.md)
      .fontFamily(this.lumenTheme.fontFamily)
      .fontSize(LumenTypography.mdSize)
      .fontColor(this.lumenTheme.colors.ink)
      .placeholderColor(this.lumenTheme.colors.inkMuted)
      .caretColor(this.lumenTheme.colors.brand)
      .backgroundColor(this.lumenTheme.colors.surface)
      .borderRadius(LumenRadius.sm)
      .borderWidth(1)
      .borderColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger :
        (this.focused ? this.lumenTheme.colors.brand : this.lumenTheme.colors.inkMuted))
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
  }
}
