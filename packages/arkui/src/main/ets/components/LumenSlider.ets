import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenTypography } from '../tokens/Tokens.generated'
import { LumenSliderState, lumenFormEditable, lumenSliderState } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { lumenDisabledOpacity } from './Styles'

@Component
export struct LumenSlider {
  @Prop label: string = ''
  @Prop value: number = 0
  @Prop min: number = 0
  @Prop max: number = 100
  @Prop step: number = 0
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  formatValue: (value: number) => string = (value: number) => String(value)
  onValueChange: (value: number) => void = (_value: number) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private state(): LumenSliderState {
    return lumenSliderState(this.value, this.min, this.max, this.step)
  }

  private sliderOptions(): SliderOptions {
    const state = this.state()
    return { value: state.value, min: state.min, max: state.max, step: state.step }
  }

  build() {
    LumenFieldGroup({ label: this.label }) {
      Text(this.formatValue(this.state().value))
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.inkSoft)
        .accessibilityLevel('no')
      Slider(this.sliderOptions())
        .width('100%')
        .height(44)
        .blockColor(this.lumenTheme.colors.brandSolid)
        .selectedColor(this.lumenTheme.colors.brandSolid)
        .trackColor(this.lumenTheme.colors.inkMuted)
        .enabled(lumenFormEditable(this.isDisabled, this.readOnly))
        .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
        .accessibilityText(this.label)
        .accessibilityDescription(this.formatValue(this.state().value))
        .onChange((proposal: number) => {
          const next = lumenSliderState(proposal, this.min, this.max, this.step).value
          if (lumenFormEditable(this.isDisabled, this.readOnly) && next !== this.state().value) this.onValueChange(next)
        })
    }
  }
}
