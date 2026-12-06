import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFormOption, lumenFormEditable, lumenFormOptions, lumenFormSelection } from './FormControls'
import { createLumenRadioGroupFallback } from './Selection'
import { lumenDisabledOpacity } from './Styles'

/** A wrapping peer-option group with native radio keyboard and checked-state semantics. */
@Component
export struct LumenSegmentedControl {
  @Prop label: string = ''
  @Prop value: string = ''
  @Prop options: LumenFormOption[] = []
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {}
  private readonly group: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column({ space: LumenSpacing.xs }) {
      if (this.label.length > 0) {
        Text(this.label)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontColor(this.lumenTheme.colors.ink)
      }
      Flex({ wrap: FlexWrap.Wrap }) {
        ForEach(lumenFormOptions(this.options), (option: LumenFormOption) => {
          Stack() {
            Radio({ value: option.value, group: this.group })
              .checked(this.value === option.value)
              .radioStyle({ checkedBackgroundColor: Color.Transparent, uncheckedBorderColor: Color.Transparent,
                indicatorColor: Color.Transparent })
              .width('100%')
              .height('100%')
              .margin(0)
              .borderRadius(LumenRadius.sm)
              .backgroundColor(this.value === option.value ? this.lumenTheme.colors.brandSolid : this.lumenTheme.colors.surfaceMuted)
              .enabled(lumenFormEditable(this.isDisabled, this.readOnly) && !(option.disabled ?? false))
              .accessibilityText(option.label)
              .accessibilityDescription(`${this.label}. ${option.description ?? ''}`)
              .onChange((checked: boolean) => {
                if (checked && lumenFormSelection(this.value, option.value, this.options, this.isDisabled, this.readOnly)) {
                  this.onValueChange(option.value)
                }
              })
            Text(option.label)
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.smSize)
              .fontWeight(LumenTypography.semiboldWeight)
              .fontColor(this.value === option.value ? this.lumenTheme.colors.onBrand : this.lumenTheme.colors.ink)
              .padding({ left: LumenSpacing.md, right: LumenSpacing.md, top: LumenSpacing.sm, bottom: LumenSpacing.sm })
              .hitTestBehavior(HitTestMode.None)
              .accessibilityLevel('no')
          }
          .constraintSize({ minWidth: 44, minHeight: 44 })
          .margin(LumenSpacing.xs)
          .opacity(this.isDisabled || (option.disabled ?? false) ? lumenDisabledOpacity : 1)
        }, (option: LumenFormOption) => option.value)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
