import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenFieldVariant, LumenLabelPlacement, lumenFieldLabelInside } from './FormAppearance'
import { LumenFormOption, lumenFormEditable, lumenFormOptions, lumenFormSelection } from './FormControls'
import { LumenButton } from './LumenButton'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFieldTrigger } from './LumenFieldTrigger'
import { LumenRadioGroup } from './LumenRadioGroup'

/** A native sheet owns focus/dismissal; caller state remains the source of selection. */
@Component
export struct LumenPicker {
  @Prop label: string = ''
  @Prop value: string = ''
  @Prop @Watch('availabilityChanged') options: LumenFormOption[] = []
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop placeholder: string = 'Choose an option'
  @Prop doneLabel: string = 'Done'
  @Prop @Watch('availabilityChanged') isDisabled: boolean = false
  @Prop @Watch('availabilityChanged') readOnly: boolean = false
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {}
  @State private open: boolean = false
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private canOpen(): boolean {
    return lumenFormEditable(this.isDisabled, this.readOnly) && lumenFormOptions(this.options).some(option => !(option.disabled ?? false))
  }

  private availabilityChanged(): void {
    if (!this.canOpen()) this.open = false
  }

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  private hasSelection(): boolean {
    return this.options.some(option => option.value === this.value)
  }

  private selectedLabel(): string {
    return this.options.find(option => option.value === this.value)?.label ?? this.placeholder
  }

  @Builder
  pickerContent() {
    Column({ space: LumenSpacing.lg }) {
      Scroll() {
        LumenRadioGroup({
          label: this.label,
          value: this.value,
          options: lumenFormOptions(this.options),
          isDisabled: !this.canOpen(),
          onValueChange: (value: string) => {
            if (lumenFormSelection(this.value, value, this.options, this.isDisabled, this.readOnly)) {
              this.onValueChange(value)
              this.open = false
            }
          }
        })
      }
      .constraintSize({ maxHeight: 320 })
      LumenButton({ label: this.doneLabel, onPress: () => { this.open = false } })
    }
    .width('100%')
    .padding(LumenSpacing.lg)
    .backgroundColor(this.lumenTheme.colors.surface)
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage,
      labelPlacement: this.labelPlacement, labelVisible: !this.labelInside(), inFieldSet: this.inFieldSet,
      controlFocused: this.focused }) {
      LumenFieldTrigger({
        value: this.selectedLabel(),
        showsPlaceholder: !this.hasSelection(),
        label: this.label,
        context: this.label,
        fieldVariant: this.fieldVariant,
        labelInside: this.labelInside(),
        inFieldSet: this.inFieldSet,
        invalid: this.errorMessage.length > 0,
        isDisabled: !this.canOpen(),
        onPress: () => { if (this.canOpen()) this.open = true },
        onFocusChange: (focused: boolean) => { this.focused = focused }
      })
        .bindSheet(this.open, this.pickerContent, {
          height: SheetSize.FIT_CONTENT,
          showClose: true,
          onDisappear: () => { this.open = false }
        })
    }
  }
}
