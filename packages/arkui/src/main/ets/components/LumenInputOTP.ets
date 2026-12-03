import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFormEditable, lumenFormMessage, lumenNormalizeOTP, lumenOTPInsert, lumenOTPLength } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { lumenDisabledOpacity, lumenFieldDescription } from './Styles'

/** One API 12 native numeric editor preserves selection and normalized paste. */
@Component
export struct LumenInputOTP {
  @Prop value: string = ''
  @Prop label: string = 'Verification code'
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop codeLength: number = 6
  @Prop masked: boolean = false
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  formatLength: (length: number) => string = (length: number) => `${length}-digit code`
  onValueChange: (value: string) => void = (_value: string) => {}
  onComplete: (value: string) => void = (_value: string) => {}
  private selectionStart: number = 0
  private selectionEnd: number = 0
  private controller: TextInputController = new TextInputController()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private validatedValue(): string {
    if (lumenNormalizeOTP(this.value, this.codeLength) !== this.value) {
      throw new RangeError('OTP value must contain at most codeLength ASCII digits.')
    }
    return this.value
  }

  private inputType(): InputType {
    if (this.masked) return InputType.NUMBER_PASSWORD
    return InputType.Number
  }

  private propose(proposal: string): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const next = lumenNormalizeOTP(proposal, this.codeLength)
    if (next === undefined || next === this.value) return
    this.onValueChange(next)
    if (next.length === lumenOTPLength(this.codeLength)) this.onComplete(next)
  }

  private paste(value: string): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const next = lumenOTPInsert(this.value, value, this.selectionStart, this.selectionEnd, this.codeLength)
    if (next !== undefined) this.propose(next)
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage }) {
      TextInput({ text: this.validatedValue(), controller: this.controller })
        .type(this.inputType())
        .showPasswordIcon(false)
        .showPassword(false)
        .enableKeyboardOnFocus(!this.readOnly)
        .width('100%')
        .constraintSize({ minHeight: 44 })
        .padding(LumenSpacing.md)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xlSize)
        .fontColor(this.lumenTheme.colors.ink)
        .caretColor(this.lumenTheme.colors.brand)
        .backgroundColor(this.lumenTheme.colors.surface)
        .borderRadius(LumenRadius.sm)
        .borderWidth(1)
        .borderColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger : this.lumenTheme.colors.inkMuted)
        .enabled(!this.isDisabled)
        .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
        .accessibilityDescription(lumenFieldDescription(this.label,
          `${this.formatLength(lumenOTPLength(this.codeLength))}. ${lumenFormMessage(this.description, this.errorMessage)}`))
        .onTextSelectionChange((start: number, end: number) => {
          this.selectionStart = start
          this.selectionEnd = end
        })
        .onWillInsert((change: InsertValue) => {
          if (!lumenFormEditable(this.isDisabled, this.readOnly)) return false
          const normalized = lumenNormalizeOTP(change.insertValue, this.codeLength)
          if (normalized === undefined) return false
          const next = lumenOTPInsert(this.value, normalized, change.insertOffset, change.insertOffset, this.codeLength)
          if (next === undefined) return false
          if (normalized !== change.insertValue) {
            this.propose(next)
            return false
          }
          return true
        })
        .onWillDelete(() => lumenFormEditable(this.isDisabled, this.readOnly))
        .onPaste((value: string, event: PasteEvent) => {
          if (event.preventDefault !== undefined) {
            event.preventDefault()
            this.paste(value)
          }
        })
        .onChange((proposal: string) => this.propose(proposal))
    }
  }
}
