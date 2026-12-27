import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import {
  LumenSelectionKind,
  LumenSelectionMetrics,
  lumenSelectionMetrics,
  lumenSelectionPalette,
  lumenSelectionShouldNotify,
  lumenToggleThumbColor
} from './Selection'
import { LumenControlSize, lumenDisabledOpacity } from './Styles'

@Component
export struct LumenToggle {
  @Prop value: boolean = false
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop isDisabled: boolean = false
  @Prop controlSize: LumenControlSize = LumenControlSize.Md
  onValueChange: (value: boolean) => void = (_value: boolean) => {
  }
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private metrics(): LumenSelectionMetrics {
    return lumenSelectionMetrics(this.controlSize, LumenSelectionKind.Toggle)
  }

  build() {
    Row({ space: LumenSpacing.sm }) {
      Row() {
        Toggle({ type: ToggleType.Switch, isOn: this.value })
        .switchPointColor(lumenToggleThumbColor(this.lumenTheme.colors, this.value))
        .switchStyle({ unselectedColor: lumenSelectionPalette(this.lumenTheme.colors).unselectedBackground })
        .selectedColor(lumenSelectionPalette(this.lumenTheme.colors).selectedBackground)
        .width(this.metrics().width)
        .height(this.metrics().height)
        .margin(0)
        .responseRegion({
          x: this.metrics().targetX,
          y: this.metrics().targetY,
          width: this.metrics().targetSize,
          height: this.metrics().targetSize
        })
        .enabled(!this.isDisabled)
        .accessibilityText(this.label)
        .accessibilityDescription(this.description)
        .onChange((next: boolean) => {
          if (lumenSelectionShouldNotify(this.value, next, this.isDisabled)) {
            this.onValueChange(next)
          }
        })
      }
      .width(this.metrics().targetSize)
      .height(this.metrics().targetSize)
      .justifyContent(FlexAlign.Center)

      Column({ space: LumenSpacing.xs }) {
        Text(this.label)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.mediumWeight)
          .fontColor(this.lumenTheme.colors.ink)
          .accessibilityLevel('no')
        if (this.description.length > 0) {
          Text(this.description)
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
    .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
  }
}
