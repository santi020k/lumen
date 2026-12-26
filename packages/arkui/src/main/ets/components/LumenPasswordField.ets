import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldFrame, LumenFieldVariant, LumenLabelPlacement, lumenFieldFrame, lumenFieldLabelInside,
  lumenFieldUsesDefaultControl } from './FormAppearance'
import { lumenFormEditable, lumenFormMessage } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFieldInsideLabel } from './LumenFieldInsideLabel'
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
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {}
  @State private revealed: boolean = false
  @State private focused: boolean = false
  private readonly fieldId: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  /** The default box keeps its own edge on focus; the other looks need a visible focus state. */
  private showsFocus(): boolean {
    return this.focused && !lumenFieldUsesDefaultControl(this.fieldVariant, this.labelInside(), this.inFieldSet)
  }

  private frame(): LumenFieldFrame {
    return lumenFieldFrame(this.lumenTheme.colors, {
      variant: this.fieldVariant,
      frameless: this.inFieldSet,
      labelInside: this.labelInside(),
      invalid: this.errorMessage.length > 0,
      focused: this.showsFocus(),
      restBorder: this.lumenTheme.colors.inkMuted,
      minHeight: 44,
      horizontalPadding: LumenSpacing.md,
      verticalPadding: LumenSpacing.md
    })
  }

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
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage,
      labelPlacement: this.labelPlacement, labelVisible: !this.labelInside(), inFieldSet: this.inFieldSet,
      controlFocused: this.focused }) {
      Row({ space: LumenSpacing.xs }) {
        Stack({ alignContent: Alignment.TopStart }) {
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
            .accessibilityDescription(lumenFieldDescription(this.label, lumenFormMessage(this.description, this.errorMessage)))
            .onSecurityStateChange((visible: boolean) => {
              this.revealed = visible && lumenFormEditable(this.isDisabled, this.readOnly)
            })
            .onFocus(() => { this.focused = true })
            .onBlur(() => {
              this.focused = false
              this.conceal()
            })
            .onChange((next: string) => {
              if (lumenFormEditable(this.isDisabled, this.readOnly) && next !== this.value) this.onValueChange(next)
            })
          if (this.labelInside()) {
            LumenFieldInsideLabel({ label: this.label, inset: this.frame().sideWidth + this.frame().horizontalPadding })
          }
        }
        .layoutWeight(1)
        LumenIconButton({ name: this.revealed ? LumenIconName.EyeOff : LumenIconName.Eye,
          label: this.revealed ? this.hideLabel : this.showLabel,
          isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly), onPress: () => this.toggleVisibility() })
      }
      .width('100%')
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
    }
  }
}
