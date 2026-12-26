import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldFrame, LumenFieldVariant, LumenLabelPlacement, lumenFieldFrame, lumenFieldLabelInside } from './FormAppearance'
import { LumenFieldCell } from './LumenFieldCell'
import { LumenFieldInsideLabel } from './LumenFieldInsideLabel'
import { createLumenRadioGroupFallback } from './Selection'
import { LumenFieldRow } from './LumenFieldRow'
import {
  LumenControlSize,
  lumenControlMetrics,
  lumenDisabledOpacity,
  lumenFieldDescription,
  resolveLumenFieldError
} from './Styles'

/**
 * Single-line text entry with a visible label. Assistive technology reads the entered value,
 * then the label and `errorMessage` as the input's description.
 */
@Component
export struct LumenTextField {
  @Prop value: string = ''
  @Prop label: string = ''
  /** Focus target for a form summary. Use a unique ID for each mounted input. */
  @Prop controlId: string = ''
  private readonly fallbackId: string = createLumenRadioGroupFallback()
  @Prop placeholder: string = ''
  @Prop controlSize: LumenControlSize = LumenControlSize.Md
  @Prop invalid: boolean = false
  @Prop errorMessage: string = ''
  @Prop isDisabled: boolean = false
  @Prop inputType: InputType = InputType.Normal
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {
  }
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private hasError(): boolean {
    return resolveLumenFieldError(this.invalid, this.errorMessage)
  }

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  private frame(): LumenFieldFrame {
    return lumenFieldFrame(this.lumenTheme.colors, {
      variant: this.fieldVariant,
      frameless: this.inFieldSet,
      labelInside: this.labelInside(),
      invalid: this.hasError(),
      focused: this.focused,
      restBorder: this.lumenTheme.colors.line,
      minHeight: lumenControlMetrics(this.controlSize).minHeight,
      horizontalPadding: lumenControlMetrics(this.controlSize).horizontalPadding,
      verticalPadding: LumenSpacing.sm
    })
  }

  @Builder
  control() {
    Stack({ alignContent: Alignment.TopStart }) {
      TextInput({ text: this.value, placeholder: this.placeholder })
        .id(this.controlId.length > 0 ? this.controlId : this.fallbackId)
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
        .placeholderFont({ family: this.lumenTheme.fontFamily })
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
        .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
        .accessibilityDescription(lumenFieldDescription(this.label, this.errorMessage))
        .onChange((value: string) => {
          this.onValueChange(value)
        })
        .onFocus(() => {
          this.focused = true
        })
        .onBlur(() => {
          this.focused = false
        })
      if (this.labelInside()) {
        LumenFieldInsideLabel({ label: this.label, inset: this.frame().sideWidth + this.frame().horizontalPadding,
          isDisabled: this.isDisabled })
      }
    }
    .width('100%')
  }

  @Builder
  supportingMessage() {
    if (this.errorMessage.length > 0) {
      Text(this.errorMessage)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xsSize)
        .fontColor(this.lumenTheme.colors.danger)
        .accessibilityLevel('no')
    }
  }

  build() {
    if (this.inFieldSet) {
      LumenFieldCell({ message: this.errorMessage, invalid: this.hasError(), messageIsError: true,
        focused: this.focused, textLevel: 'no' }) {
        this.control()
      }
    } else if (this.labelPlacement === LumenLabelPlacement.Start && this.label.length > 0) {
      LumenFieldRow({ label: this.label, controlHeight: lumenControlMetrics(this.controlSize).minHeight, labelLevel: 'no' }) {
        this.control()
        this.supportingMessage()
      }
    } else {
      Column({ space: LumenSpacing.xs }) {
        if (this.label.length > 0 && !this.labelInside()) {
          Text(this.label)
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize)
            .fontWeight(LumenTypography.mediumWeight)
            .fontColor(this.lumenTheme.colors.inkSoft)
            .accessibilityLevel('no')
        }

        this.control()
        this.supportingMessage()
      }
      .alignItems(HorizontalAlign.Start)
    }
  }
}
