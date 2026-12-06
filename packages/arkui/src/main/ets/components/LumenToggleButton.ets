import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { lumenColorWithAlpha, lumenDisabledOpacity } from './Styles'

/** Native checked ToggleType.Button semantics; color changes are static and reduced-motion safe. */
@Component
export struct LumenToggleButton {
  @Require @Prop label: string = ''
  @Prop pressed: boolean = false
  @Prop iconName: LumenIconName | undefined = undefined
  @Prop iconOnly: boolean = false
  @Prop isDisabled: boolean = false
  @Require onPressedChange: (pressed: boolean) => void = (_pressed: boolean) => {}
  @State private hovered: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  private active(): boolean { return this.pressed || this.hovered && !this.isDisabled }
  build() {
    Toggle({ type: ToggleType.Button, isOn: this.pressed }) {
      Row({ space: 6 }) {
        if (this.iconName !== undefined) { LumenIcon({ name: this.iconName, iconSize: 16, tint: this.active() ? this.lumenTheme.colors.ink : this.lumenTheme.colors.inkSoft }) }
        if (!this.iconOnly || this.iconName === undefined) {
          Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontWeight(LumenTypography.semiboldWeight)
            .fontColor(this.active() ? this.lumenTheme.colors.ink : this.lumenTheme.colors.inkSoft)
        }
      }.constraintSize({ minHeight: 36 }).padding({ left: LumenSpacing.md, right: LumenSpacing.md, top: 7, bottom: 7 })
        .backgroundColor(this.active() ? this.lumenTheme.colors.brandSoft : Color.Transparent)
        .border({ width: 1, color: this.active() ? lumenColorWithAlpha(this.lumenTheme.colors.brand, 0.28) : Color.Transparent }).borderRadius(LumenRadius.sm)
        .accessibilityLevel('no-hide-descendants')
    }.constraintSize({ minWidth: 44, minHeight: 44 }).padding(0)
      .backgroundColor(Color.Transparent).selectedColor(Color.Transparent)
      .accessibilityText(this.label).enabled(!this.isDisabled && this.label.trim().length > 0)
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
      .onHover((hovered: boolean) => { this.hovered = hovered })
      .onChange((pressed: boolean) => { if (!this.isDisabled && this.label.trim().length > 0 && pressed !== this.pressed) this.onPressedChange(pressed) })
  }
}
