import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFormEditable, lumenFormMessage } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenIconButton } from './LumenIconButton'
import { createLumenRadioGroupFallback } from './Selection'
import { lumenDisabledOpacity, lumenFieldDescription } from './Styles'

@Component
export struct LumenPasswordField {
  @Prop value: string = ''
  @Prop label: string = 'Password'
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop placeholder: string = ''
  @Prop @Watch('conceal') isDisabled: boolean = false
  @Prop @Watch('conceal') readOnly: boolean = false
  @Prop newPassword: boolean = false
  @Prop showLabel: string = 'Show password'
  @Prop hideLabel: string = 'Hide password'
  onValueChange: (value: string) => void = (_value: string) => {}
  @State private revealed: boolean = false
  private readonly fieldId: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private conceal(): void {
    this.revealed = false
  }

  private toggleVisibility(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const next = !this.revealed
    try {
      this.getUIContext().getFocusController().requestFocus(this.fieldId)
      this.revealed = next
    } catch {
      this.revealed = false
    }
  }

  aboutToDisappear(): void {
    this.conceal()
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage }) {
      Row({ space: LumenSpacing.xs }) {
        TextInput({ text: this.value, placeholder: this.placeholder })
          .id(this.fieldId)
          .type(this.newPassword ? InputType.NEW_PASSWORD : InputType.Password)
          .contentType(this.newPassword ? ContentType.NEW_PASSWORD : ContentType.PASSWORD)
          .showPasswordIcon(false)
          .showPassword(this.revealed && lumenFormEditable(this.isDisabled, this.readOnly))
          .enableAutoFill(!this.readOnly)
          .enableKeyboardOnFocus(!this.readOnly)
          .onWillInsert(() => lumenFormEditable(this.isDisabled, this.readOnly))
          .onWillDelete(() => lumenFormEditable(this.isDisabled, this.readOnly))
          .enabled(!this.isDisabled)
          .layoutWeight(1)
          .constraintSize({ minHeight: 44 })
          .padding(LumenSpacing.md)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.mdSize)
          .fontColor(this.lumenTheme.colors.ink)
          .placeholderColor(this.lumenTheme.colors.inkMuted)
          .backgroundColor(this.lumenTheme.colors.surface)
          .borderRadius(LumenRadius.sm)
          .borderWidth(1)
          .borderColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger : this.lumenTheme.colors.inkMuted)
          .accessibilityDescription(lumenFieldDescription(this.label, lumenFormMessage(this.description, this.errorMessage)))
          .onSecurityStateChange((visible: boolean) => {
            this.revealed = visible && lumenFormEditable(this.isDisabled, this.readOnly)
          })
          .onBlur(() => this.conceal())
          .onChange((next: string) => {
            if (lumenFormEditable(this.isDisabled, this.readOnly) && next !== this.value) this.onValueChange(next)
          })
        LumenIconButton({ name: this.revealed ? LumenIconName.EyeOff : LumenIconName.Eye,
          label: this.revealed ? this.hideLabel : this.showLabel,
          isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly), onPress: () => this.toggleVisibility() })
      }
      .width('100%')
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
    }
  }
}
