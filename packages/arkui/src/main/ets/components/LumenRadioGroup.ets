import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import {
  createLumenRadioGroupFallback,
  LumenRadioOption,
  LumenSelectionKind,
  LumenSelectionMetrics,
  lumenRadioGroupName,
  lumenRadioShouldSelect,
  lumenSelectionMetrics,
  lumenSelectionPalette
} from './Selection'
import { LumenControlSize, lumenDisabledOpacity } from './Styles'

/**
 * Single selection from labeled radio options with optional descriptions and disabled states.
 * Only the native `Radio` control is interactive while adjacent copy names the option.
 */
@Component
export struct LumenRadioGroup {
  @Prop value: string = ''
  @Prop label: string = ''
  @Prop groupName: string = ''
  @Prop options: LumenRadioOption[] = []
  @Prop isDisabled: boolean = false
  @Prop controlSize: LumenControlSize = LumenControlSize.Md
  onValueChange: (value: string) => void = (_value: string) => {
  }
  private readonly fallbackGroupName: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private metrics(): LumenSelectionMetrics {
    return lumenSelectionMetrics(this.controlSize, LumenSelectionKind.Radio)
  }

  private resolvedGroupName(): string {
    return lumenRadioGroupName(this.groupName, this.fallbackGroupName)
  }

  private isOptionDisabled(option: LumenRadioOption): boolean {
    return this.isDisabled || (option.disabled ?? false)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      if (this.label.length > 0) {
        Text(this.label)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
      }

      ForEach(
        this.options,
        (option: LumenRadioOption) => {
          Row({ space: LumenSpacing.sm }) {
            Row() {
              Radio({ value: option.value, group: this.resolvedGroupName() })
                .checked(this.value === option.value)
                .radioStyle({
                  checkedBackgroundColor: lumenSelectionPalette(this.lumenTheme.colors).selectedBackground,
                  uncheckedBorderColor: lumenSelectionPalette(this.lumenTheme.colors).unselectedBorder,
                  indicatorColor: lumenSelectionPalette(this.lumenTheme.colors).selectedForeground
                })
                .width(this.metrics().width)
                .height(this.metrics().height)
                .margin(0)
                .responseRegion({
                  x: this.metrics().targetX,
                  y: this.metrics().targetY,
                  width: this.metrics().targetSize,
                  height: this.metrics().targetSize
                })
                .enabled(!this.isOptionDisabled(option))
                .accessibilityText(option.label)
                .accessibilityDescription(option.description ?? '')
                .onChange((isChecked: boolean) => {
                  if (
                    lumenRadioShouldSelect(
                      this.value,
                      option.value,
                      isChecked,
                      this.isDisabled,
                      option.disabled ?? false
                    )
                  ) {
                    this.onValueChange(option.value)
                  }
                })
            }
            .width(this.metrics().targetSize)
            .height(this.metrics().targetSize)
            .justifyContent(FlexAlign.Center)

            Column({ space: LumenSpacing.xs }) {
              Text(option.label)
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.smSize)
                .fontWeight(LumenTypography.mediumWeight)
                .fontColor(this.lumenTheme.colors.ink)
                .accessibilityLevel('no')
              if (option.description !== undefined && option.description.length > 0) {
                Text(option.description)
                  .fontFamily(this.lumenTheme.fontFamily)
                  .fontSize(LumenTypography.xsSize)
                  .fontColor(this.lumenTheme.colors.inkSoft)
                  .accessibilityLevel('no')
              }
            }
            .alignItems(HorizontalAlign.Start)
            .layoutWeight(1)
          }
          .width('100%')
          .constraintSize({ minHeight: this.metrics().targetSize })
          .opacity(this.isOptionDisabled(option) ? lumenDisabledOpacity : 1)
        },
        (option: LumenRadioOption) => option.value
      )
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
