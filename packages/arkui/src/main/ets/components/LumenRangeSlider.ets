import { LumenRangeValue, lumenFormEditable, lumenRangeProposal, lumenRangeValue } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenSlider } from './LumenSlider'

/** Two independently named native adjustable controls cannot cross each other. */
@Component
export struct LumenRangeSlider {
  @Prop label: string = ''
  @Prop lowerLabel: string = 'Minimum'
  @Prop upperLabel: string = 'Maximum'
  @Prop lower: number = 0
  @Prop upper: number = 100
  @Prop min: number = 0
  @Prop max: number = 100
  @Prop step: number = 0
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  formatValue: (value: number) => string = (value: number) => String(value)
  onValueChange: (value: LumenRangeValue) => void = (_value: LumenRangeValue) => {}

  private range(): LumenRangeValue {
    return lumenRangeValue(this.lower, this.upper, this.min, this.max, this.step)
  }

  private adjust(proposal: number, lowerEndpoint: boolean): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) return
    const current = this.range()
    const next = lumenRangeProposal(current, proposal, lowerEndpoint, this.min, this.max, this.step)
    if (next.lower !== current.lower || next.upper !== current.upper) this.onValueChange(next)
  }

  build() {
    LumenFieldGroup({ label: this.label }) {
      LumenSlider({ label: this.lowerLabel, value: this.range().lower, min: this.min, max: this.max, step: this.step,
        isDisabled: this.isDisabled, readOnly: this.readOnly, formatValue: this.formatValue,
        onValueChange: (value: number) => this.adjust(value, true) })
      LumenSlider({ label: this.upperLabel, value: this.range().upper, min: this.min, max: this.max, step: this.step,
        isDisabled: this.isDisabled, readOnly: this.readOnly, formatValue: this.formatValue,
        onValueChange: (value: number) => this.adjust(value, false) })
    }
  }
}
