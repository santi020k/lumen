import { intl } from '@kit.LocalizationKit'
import { LumenIconName } from '../icons/Icons.generated'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenDecimalConfiguration, LumenDecimalKind, LumenDecimalSymbols, lumenDecimalInBounds,
  lumenDecimalSymbolsFromSamples, lumenParseDecimal, lumenStepDecimal } from './Decimal'
import { LumenFieldVariant, LumenLabelPlacement, lumenFieldLabelInside } from './FormAppearance'
import { lumenFormEditable } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFormInput } from './LumenFormInput'
import { LumenIconButton } from './LumenIconButton'

/** Exact decimal draft and step arithmetic; configuration uses ASCII decimals, editing uses the chosen locale. */
@Component
export struct LumenNumberField {
  @Prop value: string = ''
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop placeholder: string = ''
  @Prop locale: string = 'en-US'
  @Prop min: string | undefined = undefined
  @Prop max: string | undefined = undefined
  @Prop step: string = '1'
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop showStepper: boolean = true
  @Prop incrementLabel: string = 'Increase value'
  @Prop decrementLabel: string = 'Decrease value'
  @Prop invalidNumberLabel: string = 'Enter a valid number'
  @Prop outOfRangeLabel: string = 'Enter a number within the allowed range'
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {}
  @State private focused: boolean = false

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  private configuration(): LumenDecimalConfiguration {
    const configuration: LumenDecimalConfiguration = { step: this.step }
    if (this.min !== undefined) configuration.min = this.min
    if (this.max !== undefined) configuration.max = this.max
    return configuration
  }

  private symbols(): LumenDecimalSymbols {
    let formatter: intl.NumberFormat
    try {
      formatter = new intl.NumberFormat(this.locale, { useGrouping: false })
    } catch {
      formatter = new intl.NumberFormat('en-US', { useGrouping: false })
    }
    const digits: string[] = []
    for (let digit = 0; digit < 10; digit += 1) digits.push(formatter.format(digit))
    return lumenDecimalSymbolsFromSamples(digits, formatter.format(1.1), formatter.format(-1))
  }

  private validation(): string {
    if (this.errorMessage.length > 0) return this.errorMessage
    const symbols = this.symbols()
    const parsed = lumenParseDecimal(this.value, symbols)
    const inBounds = lumenDecimalInBounds(this.value, symbols, this.configuration())
    if (parsed.kind === LumenDecimalKind.Empty) return ''
    if (parsed.kind !== LumenDecimalKind.Valid) return this.invalidNumberLabel
    return inBounds ? '' : this.outOfRangeLabel
  }

  private proposal(increase: boolean): string | undefined {
    return lumenStepDecimal(this.value, increase, this.symbols(), this.configuration())
  }

  private adjust(increase: boolean): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const next = this.proposal(increase)
    if (next !== undefined) this.onValueChange(next)
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.validation(),
      labelPlacement: this.labelPlacement, labelVisible: !this.labelInside(), inFieldSet: this.inFieldSet,
      controlFocused: this.focused }) {
      LumenFormInput({ value: this.value, label: this.label, description: this.description, errorMessage: this.validation(),
        placeholder: this.placeholder, isDisabled: this.isDisabled, readOnly: this.readOnly,
        fieldVariant: this.fieldVariant, labelInside: this.labelInside(), frameless: this.inFieldSet,
        onInputFocus: () => { this.focused = true },
        onInputBlur: () => { this.focused = false },
        onValueChange: (value: string) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly)) this.onValueChange(value)
        } })
      if (this.showStepper) {
        Row({ space: LumenSpacing.sm }) {
          LumenIconButton({ name: LumenIconName.Minus, label: this.decrementLabel,
            isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly) || this.proposal(false) === undefined,
            onPress: () => this.adjust(false) })
          LumenIconButton({ name: LumenIconName.Plus, label: this.incrementLabel,
            isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly) || this.proposal(true) === undefined,
            onPress: () => this.adjust(true) })
        }
        .padding({ left: this.inFieldSet ? LumenSpacing.sm : 0, bottom: this.inFieldSet ? LumenSpacing.sm : 0 })
      }
    }
  }
}
