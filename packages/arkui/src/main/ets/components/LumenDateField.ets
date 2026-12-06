import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenCalendarDay, lumenCalendarDayKey, lumenClampDate, lumenDateForPicker, lumenDateFromPicker,
  lumenDateInBounds, lumenToday } from './DateTime'
import { lumenFormEditable, lumenFormMessage } from './FormControls'
import { LumenButton } from './LumenButton'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenButtonIntent } from './Styles'

@Component
export struct LumenDateField {
  @Prop label: string = ''
  @Prop value: LumenCalendarDay | undefined = undefined
  @Prop min: LumenCalendarDay | undefined = undefined
  @Prop max: LumenCalendarDay | undefined = undefined
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop placeholder: string = 'Choose a date'
  @Prop confirmLabel: string = 'Confirm'
  @Prop dismissLabel: string = 'Cancel'
  @Prop @Watch('availabilityChanged') isDisabled: boolean = false
  @Prop @Watch('availabilityChanged') readOnly: boolean = false
  formatValue: (value: LumenCalendarDay) => string = lumenCalendarDayKey
  onValueChange: (value: LumenCalendarDay) => void = (_value: LumenCalendarDay) => {}
  @State private open: boolean = false
  @State private draft: LumenCalendarDay = lumenToday()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private availabilityChanged(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) this.open = false
  }

  private begin(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    this.draft = lumenClampDate(this.value ?? lumenToday(), this.min, this.max)
    this.open = true
  }

  private pickerOptions(): DatePickerOptions {
    return { start: lumenDateForPicker(this.min ?? { year: 1, month: 1, day: 1 }),
      end: lumenDateForPicker(this.max ?? { year: 9999, month: 12, day: 31 }), selected: lumenDateForPicker(this.draft) }
  }

  private displayValue(): string {
    return this.value === undefined ? this.placeholder : this.formatValue(this.value)
  }

  @Builder
  pickerContent() {
    Column({ space: LumenSpacing.md }) {
      DatePicker(this.pickerOptions())
        .lunar(false)
        .width('100%')
        .textStyle({ color: this.lumenTheme.colors.ink, font: { family: this.lumenTheme.fontFamily } })
        .selectedTextStyle({ color: this.lumenTheme.colors.brandSolid, font: { family: this.lumenTheme.fontFamily } })
        .disappearTextStyle({ color: this.lumenTheme.colors.inkMuted, font: { family: this.lumenTheme.fontFamily } })
        .accessibilityText(this.label)
        .enabled(lumenFormEditable(this.isDisabled, this.readOnly))
        .onDateChange((date: Date) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly)) this.draft = lumenClampDate(lumenDateFromPicker(date), this.min, this.max)
        })
      Row({ space: LumenSpacing.sm }) {
        LumenButton({ label: this.dismissLabel, intent: LumenButtonIntent.Quiet, onPress: () => { this.open = false } })
        LumenButton({ label: this.confirmLabel, isDisabled: !lumenDateInBounds(this.draft, this.min, this.max), onPress: () => {
          if (lumenFormEditable(this.isDisabled, this.readOnly) && lumenDateInBounds(this.draft, this.min, this.max)) {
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
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage }) {
      LumenButton({ label: this.displayValue(), intent: LumenButtonIntent.Secondary,
        isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly), onPress: () => this.begin() })
        .accessibilityDescription(`${this.label}. ${lumenFormMessage(this.description, this.errorMessage)}`)
        .bindSheet(this.open, this.pickerContent, { height: SheetSize.FIT_CONTENT, showClose: true,
          onDisappear: () => { this.open = false } })
    }
  }
}
