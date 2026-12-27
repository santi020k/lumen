import { LumenCalendarDay, LumenDateRangeValue, lumenCalendarDayKey, lumenCalendarOrdinal,
  lumenDateInBounds, lumenDateRangeStart } from './DateTime'
import { LumenFieldVariant, LumenLabelPlacement } from './FormAppearance'
import { lumenFormEditable } from './FormControls'
import { LumenDateField } from './LumenDateField'
import { LumenFieldGroup } from './LumenFieldGroup'

@Component
export struct LumenDateRangeField {
  @Prop label: string = ''
  @Prop startLabel: string = 'Start date'
  @Prop endLabel: string = 'End date'
  @Prop start: LumenCalendarDay | undefined = undefined
  @Prop end: LumenCalendarDay | undefined = undefined
  @Prop min: LumenCalendarDay | undefined = undefined
  @Prop max: LumenCalendarDay | undefined = undefined
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  /** Look and label placement of the two date fields. The range label stays on top. */
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  formatValue: (value: LumenCalendarDay) => string = lumenCalendarDayKey
  onValueChange: (value: LumenDateRangeValue) => void = (_value: LumenDateRangeValue) => {}

  private endMinimum(): LumenCalendarDay | undefined {
    if (this.start === undefined) return this.min
    if (this.min === undefined || lumenCalendarOrdinal(this.start) > lumenCalendarOrdinal(this.min)) return this.start
    return this.min
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage }) {
      LumenDateField({ label: this.startLabel, value: this.start, min: this.min, max: this.max,
        isDisabled: this.isDisabled, readOnly: this.readOnly, formatValue: this.formatValue, errorMessage: this.errorMessage,
        fieldVariant: this.fieldVariant, labelPlacement: this.labelPlacement,
        onValueChange: (date: LumenCalendarDay) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly) && lumenDateInBounds(date, this.min, this.max)) {
            this.onValueChange(lumenDateRangeStart(date, this.end))
          }
        } })
      LumenDateField({ label: this.endLabel, value: this.end, min: this.endMinimum(), max: this.max,
        isDisabled: this.isDisabled, readOnly: this.readOnly, formatValue: this.formatValue, errorMessage: this.errorMessage,
        fieldVariant: this.fieldVariant, labelPlacement: this.labelPlacement,
        onValueChange: (date: LumenCalendarDay) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly) && lumenDateInBounds(date, this.endMinimum(), this.max)) {
            this.onValueChange({ start: this.start, end: date })
          }
        } })
    }
  }
}
