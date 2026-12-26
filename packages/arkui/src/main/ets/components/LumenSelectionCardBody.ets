import { LengthMetrics } from '@kit.ArkUI'
import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { LumenSelectionCardColors, LumenSelectionCardLayout, LumenSelectionCardVariant, lumenSelectionCardColors,
  lumenSelectionCardInset, lumenSelectionCardLayout } from './SelectionCards'

/**
 * Internal tile, chip and choice-list layouts of the selection cards. The caller supplies the native
 * control, which owns the response region and the accessible state; everything else is presentational.
 */
@Component
export struct LumenSelectionCardBody {
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop icon: LumenIconName | undefined = undefined
  @Prop variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline
  @Prop inChoiceList: boolean = false
  @Prop selected: boolean = false
  @Prop invalid: boolean = false
  @Prop isDisabled: boolean = false
  @Prop focused: boolean = false
  onCardResize: (width: number, height: number) => void = (_width: number, _height: number) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam control: () => void = this.emptyContent
  @BuilderParam addon: () => void = this.emptyContent

  private arrangement(): LumenSelectionCardLayout {
    return lumenSelectionCardLayout(this.variant, this.inChoiceList)
  }

  private colors(): LumenSelectionCardColors {
    return lumenSelectionCardColors(this.lumenTheme.colors, this.selected, this.variant, this.invalid, this.isDisabled,
      this.focused, this.inChoiceList)
  }

  private resized(area: Area): void {
    this.onCardResize(Number(area.width), Number(area.height))
  }

  @Builder
  cardIcon(iconSize: number) {
    if (this.icon !== undefined) {
      LumenIcon({ name: this.icon, iconSize: iconSize, tint: this.colors().icon })
        .hitTestBehavior(HitTestMode.None)
        .accessibilityLevel('no-hide-descendants')
    }
  }

  @Builder
  cardText() {
    Column({ space: LumenSpacing.xs }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontWeight(LumenTypography.semiboldWeight)
        .fontColor(this.colors().label)
      if (this.description.length > 0) {
        Text(this.description)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontColor(this.colors().description)
      }
      this.addon()
    }
    .alignItems(HorizontalAlign.Start)
    .hitTestBehavior(HitTestMode.None)
    .accessibilityLevel('no-hide-descendants')
  }

  build() {
    if (this.arrangement() === LumenSelectionCardLayout.Chip) {
      Stack() {
        Row({ space: LumenSpacing.sm }) {
          this.cardIcon(18)
          Text(this.label)
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize)
            .fontWeight(LumenTypography.semiboldWeight)
            .fontColor(this.colors().label)
        }
        .hitTestBehavior(HitTestMode.None)
        .accessibilityLevel('no-hide-descendants')
        this.control()
      }
      .constraintSize({ minWidth: 44, minHeight: 44 })
      .padding({
        left: lumenSelectionCardInset(this.colors().borderWidth),
        right: lumenSelectionCardInset(this.colors().borderWidth)
      })
      .backgroundColor(this.colors().background)
      .borderRadius(LumenRadius.full)
      .borderWidth(this.colors().borderWidth)
      .borderColor(this.colors().border)
      .opacity(this.colors().opacity)
      .onAreaChange((_oldArea: Area, area: Area) => this.resized(area))
    } else if (this.arrangement() === LumenSelectionCardLayout.Tile) {
      Stack({ alignContent: Alignment.TopEnd }) {
        Column({ space: LumenSpacing.md }) {
          this.cardIcon(28)
          Row() {
            this.cardText()
          }
          // Without an icon the text shares the first row with the control.
          .padding({ end: LengthMetrics.vp(this.icon === undefined ? 28 : 0) })
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
        this.control()
      }
      .width('100%')
      .constraintSize({ minHeight: 44 })
      .padding(lumenSelectionCardInset(this.colors().borderWidth))
      .backgroundColor(this.colors().background)
      .borderRadius(LumenRadius.lg)
      .borderWidth(this.colors().borderWidth)
      .borderColor(this.colors().border)
      .opacity(this.colors().opacity)
      .onAreaChange((_oldArea: Area, area: Area) => this.resized(area))
    } else {
      Row({ space: LumenSpacing.sm }) {
        this.cardIcon(20)
        Row() {
          this.cardText()
        }
        .layoutWeight(1)
        this.control()
      }
      .width('100%')
      .constraintSize({ minHeight: 44 })
      .alignItems(VerticalAlign.Center)
      .padding(lumenSelectionCardInset(this.colors().borderWidth))
      .backgroundColor(this.colors().background)
      .borderWidth(this.colors().borderWidth)
      .borderColor(this.colors().border)
      .opacity(this.colors().opacity)
      .onAreaChange((_oldArea: Area, area: Area) => this.resized(area))
    }
  }
}
