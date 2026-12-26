import { i18n } from '@kit.LocalizationKit'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenFieldVariant, LumenLabelPlacement, lumenFieldEdgeColor, lumenFieldLabelInside, lumenFieldSetFill } from './FormAppearance'
import { LumenFormOption, lumenFormEditable } from './FormControls'
import { LumenAutocomplete } from './LumenAutocomplete'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFormInput } from './LumenFormInput'
import { LumenPhoneCountry, LumenPhoneNumber, lumenChangePhoneCountry, lumenEmptyPhoneNumber,
  lumenPhoneCountries, lumenResolvePhoneInput, lumenSanitizePhone } from './Phone'

/** Pinned metadata governs validation/E.164; the API 12 platform formatter supplies as-you-type display. */
@Component
export struct LumenPhoneInput {
  @Prop label: string = 'Phone number'
  @Prop @Watch('valueChanged') value: LumenPhoneNumber = lumenEmptyPhoneNumber()
  @Prop @Watch('valueChanged') countries: string[] = []
  @Prop @Watch('valueChanged') locale: string = 'en-US'
  @Prop countryLabel: string = 'Country'
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop invalidNumberLabel: string = 'Enter a valid phone number'
  @Prop placeholder: string = ''
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the country and the number as two stacked `LumenFieldSet` cells. */
  @Prop inFieldSet: boolean = false
  onValueChange: (value: LumenPhoneNumber) => void = (_value: LumenPhoneNumber) => {}
  @State private countryQuery: string = ''
  @State private numberFocused: boolean = false
  private lastCountry: string = ''
  private lastLocale: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  aboutToAppear(): void { this.valueChanged() }
  private labelInside(): boolean { return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet) }
  /** The country label stays above its input when the phone label sits beside both. */
  private countryPlacement(): LumenLabelPlacement {
    return this.labelPlacement === LumenLabelPlacement.Inside ? LumenLabelPlacement.Inside : LumenLabelPlacement.Top
  }
  private effectiveValue(): LumenPhoneNumber {
    if (lumenPhoneCountries(this.countries).some(country => country.regionCode === this.value.country.regionCode)) return this.value
    return lumenResolvePhoneInput(this.value.country.regionCode, this.value.nationalNumber, this.countries)
  }
  private countryName(country: LumenPhoneCountry): string {
    try { return `${i18n.System.getDisplayCountry(country.regionCode, this.locale)} (${country.callingCode})` }
    catch { return `${country.regionCode} (${country.callingCode})` }
  }
  private valueChanged(): void {
    const country = this.effectiveValue().country
    if (country.regionCode !== this.lastCountry || this.locale !== this.lastLocale) {
      this.lastLocale = this.locale
      this.lastCountry = country.regionCode
      this.countryQuery = this.countryName(country)
    }
  }
  private options(): LumenFormOption[] {
    const selected = this.countryName(this.effectiveValue().country)
    const query = this.countryQuery === selected ? '' : this.countryQuery.toLocaleLowerCase()
    return lumenPhoneCountries(this.countries).map((country: LumenPhoneCountry): LumenFormOption => ({
      value: country.regionCode, label: this.countryName(country) }))
      .filter(option => query.length === 0 || option.label.toLocaleLowerCase().includes(query) || option.value.toLowerCase().includes(query))
      .sort((left: LumenFormOption, right: LumenFormOption): number => left.label.localeCompare(right.label))
  }
  private validation(): string {
    if (this.errorMessage.length > 0) return this.errorMessage
    const value = this.effectiveValue()
    return value.nationalNumber.length > 0 && !value.isValid ? this.invalidNumberLabel : ''
  }
  private formatPartial(value: LumenPhoneNumber): LumenPhoneNumber {
    if (value.isValid || value.nationalNumber.length > 18) return value
    try {
      const formatter = new i18n.PhoneNumberFormat(value.country.regionCode, { type: 'TYPING' })
      const formatted = formatter.format(value.nationalNumber)
      if (lumenSanitizePhone(formatted) === lumenSanitizePhone(value.nationalNumber)) value.nationalNumber = formatted
    } catch {
      // A device formatter may not support a region; the metadata-backed draft remains intact.
    }
    return value
  }

  @Builder
  countryControl() {
    LumenAutocomplete({ label: this.countryLabel, value: this.effectiveValue().country.regionCode,
      query: this.countryQuery, options: this.options(), isDisabled: this.isDisabled, readOnly: this.readOnly,
      fieldVariant: this.fieldVariant, labelPlacement: this.countryPlacement(), inFieldSet: this.inFieldSet,
      onQueryChange: (query: string) => { if (lumenFormEditable(this.isDisabled, this.readOnly)) this.countryQuery = query },
      onValueChange: (country: string) => {
        if (lumenFormEditable(this.isDisabled, this.readOnly)) {
          const next = this.formatPartial(lumenChangePhoneCountry(this.effectiveValue(), country, this.countries))
          this.countryQuery = this.countryName(next.country)
          this.onValueChange(next)
        }
      } })
  }

  @Builder
  numberControl() {
    LumenFormInput({ label: this.label, value: this.effectiveValue().nationalNumber, inputType: InputType.PhoneNumber,
      description: this.description, errorMessage: this.validation(), placeholder: this.placeholder,
      isDisabled: this.isDisabled, readOnly: this.readOnly,
      fieldVariant: this.fieldVariant, labelInside: this.labelInside(), frameless: this.inFieldSet,
      onInputFocus: () => { this.numberFocused = true },
      onInputBlur: () => { this.numberFocused = false },
      onValueChange: (input: string) => {
        if (lumenFormEditable(this.isDisabled, this.readOnly)) {
          this.onValueChange(this.formatPartial(lumenResolvePhoneInput(this.effectiveValue().country.regionCode, input, this.countries)))
        }
      } })
  }

  build() {
    if (this.inFieldSet) {
      Column({ space: 1 }) {
        Column() { this.countryControl() }
          .width('100%').backgroundColor(lumenFieldSetFill(this.lumenTheme.colors, this.fieldVariant))
        Column() {
          LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.validation(),
            labelVisible: !this.labelInside(), inFieldSet: true, controlFocused: this.numberFocused }) {
            this.numberControl()
          }
        }
        .width('100%').backgroundColor(lumenFieldSetFill(this.lumenTheme.colors, this.fieldVariant))
      }
      .width('100%').backgroundColor(lumenFieldEdgeColor(this.lumenTheme.colors))
    } else {
      LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.validation(),
        labelPlacement: this.labelPlacement, labelVisible: !this.labelInside() }) {
        Column({ space: LumenSpacing.sm }) {
          this.countryControl()
          this.numberControl()
        }.width('100%')
      }
    }
  }
}
