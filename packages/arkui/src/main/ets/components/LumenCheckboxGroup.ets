import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFormOption, lumenFormLabel, lumenFormMessage, lumenFormOptions } from './FormControls'
import { LumenCheckbox } from './LumenCheckbox'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenSelectionOrientation, lumenCheckboxGroupProposal } from './SelectionCards'

@Component
export struct LumenCheckboxGroup {
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop values: string[] = []
  @Prop options: LumenFormOption[] = []
  @Prop orientation: LumenSelectionOrientation = LumenSelectionOrientation.Vertical
  @Prop required: boolean = false
  @Prop requiredLabel: string = 'Required'
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  onValuesChange: (values: string[]) => void = (_values: string[]) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private change(value: string, checked: boolean): void {
    const next = lumenCheckboxGroupProposal(this.values, this.options, value, checked, this.isDisabled, this.readOnly)
    if (next !== undefined) this.onValuesChange(next)
  }
  private optionDescription(option: LumenFormOption): string {
    return `${lumenFormLabel(this.label, this.required, this.requiredLabel)}. ${option.description ?? ''}. ${lumenFormMessage(this.description, this.errorMessage)}`
  }

  @Builder
  optionControl(option: LumenFormOption) {
    LumenCheckbox({ label: option.label, description: option.description ?? '', checked: this.values.includes(option.value),
      isDisabled: this.isDisabled || this.readOnly || (option.disabled ?? false),
      onCheckedChange: (checked: boolean) => this.change(option.value, checked) })
      .accessibilityDescription(this.optionDescription(option))
  }

  build() {
    Column({ space: LumenSpacing.xs }) {
      Text(lumenFormLabel(this.label, this.required, this.requiredLabel))
        .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontWeight(LumenTypography.semiboldWeight)
        .fontColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger : this.lumenTheme.colors.ink)
      LumenFieldGroup({ description: this.description, errorMessage: this.errorMessage }) {
        if (this.orientation === LumenSelectionOrientation.Horizontal) {
          Flex({ wrap: FlexWrap.Wrap }) {
            ForEach(lumenFormOptions(this.options), (option: LumenFormOption) => {
              Row() { this.optionControl(option) }.width('48%').constraintSize({ minWidth: 160, maxWidth: '100%' }).margin({ right: LumenSpacing.md, bottom: LumenSpacing.md })
            }, (option: LumenFormOption) => option.value)
          }.width('100%')
        } else {
          Column({ space: LumenSpacing.md }) {
            ForEach(lumenFormOptions(this.options), (option: LumenFormOption) => { this.optionControl(option) }, (option: LumenFormOption) => option.value)
          }.width('100%')
        }
      }
    }.width('100%').alignItems(HorizontalAlign.Start)
      .accessibilityLevel('yes').accessibilityText(this.label)
      .accessibilityDescription(lumenFormMessage(this.description, this.errorMessage))
  }
}
