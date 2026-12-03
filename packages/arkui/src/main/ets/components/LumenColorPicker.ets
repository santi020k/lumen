import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenColorEcho, LumenColorSwatch, LumenHSVA, LumenRGBA, formatLumenColor, lumenColorForArkUI, lumenColorSwatches,
  lumenHSVAToRGBA, lumenRGBAToHSVA, parseLumenColor } from './ColorPicker'
import { lumenFormEditable } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFormInput } from './LumenFormInput'
import { LumenSlider } from './LumenSlider'
import { createLumenRadioGroupFallback } from './Selection'

@Component
export struct LumenColorPicker {
  @Prop label: string = 'Color'
  @Prop @Watch('externalChanged') value: string = '#000000'
  @Prop @Watch('externalChanged') allowAlpha: boolean = false
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop palette: LumenColorSwatch[] = []
  @Prop fieldLabel: string = 'Hex or RGBA color'
  @Prop hueLabel: string = 'Hue'
  @Prop saturationLabel: string = 'Saturation'
  @Prop brightnessLabel: string = 'Brightness'
  @Prop alphaLabel: string = 'Opacity'
  @Prop invalidLabel: string = 'Enter a valid color'
  @Prop previewLabel: string = 'Selected color'
  onValueChange: (value: string) => void = (_value: string) => {}
  @State private draft: string = ''
  @State private channels: LumenHSVA = { hue: 0, saturation: 0, value: 0, alpha: 1 }
  private readonly echo: LumenColorEcho = new LumenColorEcho()
  private previousAlpha: boolean = false
  private readonly group: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  aboutToAppear(): void { this.externalChanged() }
  private externalChanged(): void {
    this.draft = this.value
    const preserveChannels = this.echo.consume(this.value, this.previousAlpha !== this.allowAlpha)
    const color = parseLumenColor(this.value)
    if (color !== null && formatLumenColor(color, this.allowAlpha) !== null && !preserveChannels) {
      const channels = lumenRGBAToHSVA(color)
      if (channels !== null) this.channels = channels
    }
    this.previousAlpha = this.allowAlpha
  }
  private currentColor(): LumenRGBA {
    return lumenHSVAToRGBA(this.channels) ?? { red: 0, green: 0, blue: 0, alpha: 1 }
  }
  private validation(): string {
    const parsed = parseLumenColor(this.draft)
    return parsed === null || formatLumenColor(parsed, this.allowAlpha) === null ? this.invalidLabel : ''
  }
  private emit(color: LumenRGBA): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const value = formatLumenColor(color, this.allowAlpha)
    if (value === null) return
    if (value !== this.value) {
      this.echo.emitted(value)
      this.onValueChange(value)
    }
  }
  private edit(value: string): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    this.draft = value
    const parsed = parseLumenColor(value)
    if (parsed === null || formatLumenColor(parsed, this.allowAlpha) === null) return
    const channels = lumenRGBAToHSVA(parsed)
    if (channels !== null) this.channels = channels
    this.emit(parsed)
  }
  private channel(index: number, value: number): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const next: LumenHSVA = { hue: index === 0 ? value : this.channels.hue,
      saturation: index === 1 ? value : this.channels.saturation,
      value: index === 2 ? value : this.channels.value,
      alpha: this.allowAlpha ? (index === 3 ? value : this.channels.alpha) : 1 }
    const color = lumenHSVAToRGBA(next)
    if (color === null) return
    this.channels = next
    this.draft = formatLumenColor(color, this.allowAlpha) ?? this.draft
    this.emit(color)
  }
  private swatchColor(swatch: LumenColorSwatch): string {
    const color = parseLumenColor(swatch.value)
    return color === null ? this.lumenTheme.colors.surfaceMuted : lumenColorForArkUI(color)
  }
  private swatchSelected(swatch: LumenColorSwatch): boolean {
    const selected = parseLumenColor(this.value)
    const candidate = parseLumenColor(swatch.value)
    return selected !== null && candidate !== null &&
      formatLumenColor(selected, true) === formatLumenColor(candidate, true)
  }
  private swatchEnabled(swatch: LumenColorSwatch): boolean {
    const parsed = parseLumenColor(swatch.value)
    return lumenFormEditable(this.isDisabled, this.readOnly) && !(swatch.disabled ?? false) &&
      parsed !== null && formatLumenColor(parsed, this.allowAlpha) !== null
  }

  build() {
    LumenFieldGroup({ label: this.label }) {
      Row() {}
        .height(44).width('100%').backgroundColor(lumenColorForArkUI(this.currentColor())).borderRadius(LumenRadius.sm)
        .borderWidth(1).borderColor(this.lumenTheme.colors.inkMuted).accessibilityLevel('yes')
        .accessibilityText(`${this.previewLabel}. ${this.value}`)
      LumenFieldGroup({ label: this.fieldLabel, errorMessage: this.validation() }) {
        LumenFormInput({ value: this.draft, label: this.fieldLabel, errorMessage: this.validation(),
          isDisabled: this.isDisabled, readOnly: this.readOnly, onValueChange: (value: string) => this.edit(value) })
      }
      LumenSlider({ label: this.hueLabel, value: this.channels.hue, min: 0, max: 360, step: 1,
        isDisabled: this.isDisabled, readOnly: this.readOnly, onValueChange: (value: number) => this.channel(0, value) })
      LumenSlider({ label: this.saturationLabel, value: this.channels.saturation, min: 0, max: 1, step: 0.01,
        isDisabled: this.isDisabled, readOnly: this.readOnly, onValueChange: (value: number) => this.channel(1, value) })
      LumenSlider({ label: this.brightnessLabel, value: this.channels.value, min: 0, max: 1, step: 0.01,
        isDisabled: this.isDisabled, readOnly: this.readOnly, onValueChange: (value: number) => this.channel(2, value) })
      if (this.allowAlpha) {
        LumenSlider({ label: this.alphaLabel, value: this.channels.alpha, min: 0, max: 1, step: 0.01,
          isDisabled: this.isDisabled, readOnly: this.readOnly, onValueChange: (value: number) => this.channel(3, value) })
      }
      Flex({ wrap: FlexWrap.Wrap }) {
        ForEach(lumenColorSwatches(this.palette), (swatch: LumenColorSwatch) => {
          Column({ space: LumenSpacing.xs }) {
            Radio({ value: swatch.value, group: this.group })
              .checked(this.swatchSelected(swatch))
              .width(44).height(44).margin(0)
              .backgroundColor(this.swatchColor(swatch)).borderRadius(LumenRadius.sm)
              .borderWidth(1).borderColor(this.lumenTheme.colors.inkMuted)
              .enabled(this.swatchEnabled(swatch)).accessibilityText(swatch.label)
              .onChange((checked: boolean) => { if (checked && this.swatchEnabled(swatch)) this.edit(swatch.value) })
            Text(swatch.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
              .fontColor(this.lumenTheme.colors.inkSoft).accessibilityLevel('no')
          }.margin(LumenSpacing.xs)
        }, (swatch: LumenColorSwatch) => swatch.id)
      }
    }
  }
}
