import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenTimeSelection, lumenTimeInBounds, lumenTimeKey, lumenTimeValid } from './DateTime'
import { LumenFieldVariant, LumenLabelPlacement, lumenFieldLabelInside } from './FormAppearance'
import { lumenFormEditable, lumenFormMessage } from './FormControls'
import { LumenButton } from './LumenButton'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFieldTrigger } from './LumenFieldTrigger'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenButtonIntent } from './Styles'

@Component
export struct LumenTimeField {
  @Prop label: string = ''
  @Prop value: LumenTimeSelection | undefined = undefined
  @Prop min: LumenTimeSelection | undefined = undefined
  @Prop max: LumenTimeSelection | undefined = undefined
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop placeholder: string = 'Choose a time'
  @Prop confirmLabel: string = 'Confirm'
  @Prop dismissLabel: string = 'Cancel'
  @Prop rangeErrorLabel: string = 'Choose a time within the allowed range'
  @Prop is24Hour: boolean = true
  @Prop @Watch('availabilityChanged') isDisabled: boolean = false
  @Prop @Watch('availabilityChanged') readOnly: boolean = false
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  formatValue: (value: LumenTimeSelection) => string = lumenTimeKey
  onValueChange: (value: LumenTimeSelection) => void = (_value: LumenTimeSelection) => {}
  @State private open: boolean = false
  @State private focused: boolean = false
  @State private draft: LumenTimeSelection = { hour: 0, minute: 0 }
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private availabilityChanged(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) this.open = false
  }

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  private begin(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    if (this.value !== undefined && !lumenTimeValid(this.value)) throw new RangeError('Invalid wall-clock time.')
    const fallback: LumenTimeSelection = this.min ?? { hour: 0, minute: 0 }
    this.draft = this.value !== undefined && lumenTimeInBounds(this.value, this.min, this.max) ? this.value : fallback
    lumenTimeInBounds(this.draft, this.min, this.max)
    this.open = true
  }

  private displayValue(): string {
    return this.value === undefined ? this.placeholder : this.formatValue(this.value)
  }

  @Builder
  pickerContent() {
    Column({ space: LumenSpacing.md }) {
      TimePicker({ selected: new Date(2000, 0, 1, this.draft.hour, this.draft.minute) })
        .useMilitaryTime(this.is24Hour)
        .width('100%')
        .textStyle({ color: this.lumenTheme.colors.ink, font: { family: this.lumenTheme.fontFamily } })
        .selectedTextStyle({ color: this.lumenTheme.colors.brandSolid, font: { family: this.lumenTheme.fontFamily } })
        .disappearTextStyle({ color: this.lumenTheme.colors.inkMuted, font: { family: this.lumenTheme.fontFamily } })
        .accessibilityText(this.label)
        .enabled(lumenFormEditable(this.isDisabled, this.readOnly))
        .onChange((value: TimePickerResult) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly)) this.draft = { hour: value.hour, minute: value.minute }
        })
      if (!lumenTimeInBounds(this.draft, this.min, this.max)) {
        LumenFormStatus({ message: this.rangeErrorLabel, isError: true })
      }
      Row({ space: LumenSpacing.sm }) {
        LumenButton({ label: this.dismissLabel, intent: LumenButtonIntent.Quiet, onPress: () => { this.open = false } })
        LumenButton({ label: this.confirmLabel, isDisabled: !lumenTimeInBounds(this.draft, this.min, this.max), onPress: () => {
          if (lumenFormEditable(this.isDisabled, this.readOnly) && lumenTimeInBounds(this.draft, this.min, this.max)) {
            this.onValueChange(this.draft)
            this.open = false
          }
        } })
      }
    }
    .width('100%')
    .padding(LumenSpacing.lg)
    .backgroundColor(this.lumenTheme.colors.surface)
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage,
      labelPlacement: this.labelPlacement, labelVisible: !this.labelInside(), inFieldSet: this.inFieldSet,
      controlFocused: this.focused }) {
      LumenFieldTrigger({ value: this.displayValue(), showsPlaceholder: this.value === undefined, label: this.label,
        context: `${this.label}. ${lumenFormMessage(this.description, this.errorMessage)}`, iconName: LumenIconName.Clock,
        fieldVariant: this.fieldVariant, labelInside: this.labelInside(), inFieldSet: this.inFieldSet,
        invalid: this.errorMessage.length > 0, isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly),
        onPress: () => this.begin(), onFocusChange: (focused: boolean) => { this.focused = focused } })
        .bindSheet(this.open, this.pickerContent, { height: SheetSize.FIT_CONTENT, showClose: true,
          onDisappear: () => { this.open = false } })
    }
  }
}
