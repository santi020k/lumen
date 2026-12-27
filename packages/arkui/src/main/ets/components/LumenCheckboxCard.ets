import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { LumenSelectionCardBody } from './LumenSelectionCardBody'
import { LumenSelectionCardColors, LumenSelectionCardLayout, LumenSelectionCardRegion, LumenSelectionCardVariant,
  lumenSelectionCardColors, lumenSelectionCardDimension, lumenSelectionCardLayout, lumenSelectionCardRegion,
  lumenSelectionCardShouldNotify } from './SelectionCards'

/** One native checkbox owns the entire card response region; addon content is presentational. */
@Component
export struct LumenCheckboxCard {
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop checked: boolean = false
  @Prop icon: LumenIconName | undefined = undefined
  @Prop variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline
  @Prop invalid: boolean = false
  @Prop errorMessage: string = ''
  @Prop addonDescription: string = ''
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  /** Draws the card as a row of the `LumenChoiceList` around it. */
  @Prop inChoiceList: boolean = false
  onCheckedChange: (checked: boolean) => void = (_checked: boolean) => {}
  @State private focused: boolean = false
  @State private cardWidth: number = 44
  @State private cardHeight: number = 44
  @State private controlX: number = 0
  @State private controlY: number = 0
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyAddon() {}
  @BuilderParam addon: () => void = this.emptyAddon

  private hasError(): boolean {
    return this.invalid || this.errorMessage.length > 0
  }

  private region(): LumenSelectionCardRegion {
    return lumenSelectionCardRegion(this.controlX, this.controlY, this.cardWidth, this.cardHeight)
  }

  private colors(): LumenSelectionCardColors {
    return lumenSelectionCardColors(this.lumenTheme.colors, this.checked, this.variant, this.hasError(), this.isDisabled, this.focused, this.inChoiceList)
  }

  @Builder
  arrangedControl() {
    Checkbox()
      .select(this.checked).width(18).height(18).margin(0)
      .unselectedColor(this.colors().indicatorBorder).selectedColor(this.colors().indicatorBackground)
      .mark({ strokeColor: this.colors().indicatorForeground })
      .responseRegion({ x: this.region().x, y: this.region().y, width: this.region().width, height: this.region().height })
      .enabled(!this.isDisabled && !this.readOnly)
      .accessibilityText(this.label)
      .accessibilityDescription(`${this.description}. ${this.addonDescription}. ${this.errorMessage}`)
      .onFocus(() => { this.focused = true }).onBlur(() => { this.focused = false })
      .onChange((checked: boolean) => {
        if (lumenSelectionCardShouldNotify(this.checked, checked, this.isDisabled, this.readOnly)) this.onCheckedChange(checked)
      })
      .onAreaChange((_oldArea: Area, newArea: Area) => {
        this.controlX = Number(newArea.position.x)
        this.controlY = Number(newArea.position.y)
      })
  }

  build() {
    if (lumenSelectionCardLayout(this.variant, this.inChoiceList) === LumenSelectionCardLayout.Card) {
      Row({ space: LumenSpacing.sm }) {
        Checkbox()
          .select(this.checked).width(18).height(18).margin(0)
          .unselectedColor(this.colors().border).selectedColor(this.colors().indicatorBackground)
          .mark({ strokeColor: this.colors().indicatorForeground })
          .responseRegion({ x: -LumenSpacing.lg, y: -LumenSpacing.lg, width: this.cardWidth, height: this.cardHeight })
          .enabled(!this.isDisabled && !this.readOnly)
          .accessibilityText(this.label)
          .accessibilityDescription(`${this.description}. ${this.addonDescription}. ${this.errorMessage}`)
          .onFocus(() => { this.focused = true }).onBlur(() => { this.focused = false })
          .onChange((checked: boolean) => {
            if (lumenSelectionCardShouldNotify(this.checked, checked, this.isDisabled, this.readOnly)) this.onCheckedChange(checked)
          })
        if (this.icon !== undefined) {
          LumenIcon({ name: this.icon, iconSize: 20, tint: this.colors().description })
            .hitTestBehavior(HitTestMode.None).accessibilityLevel('no-hide-descendants')
        }
        Column({ space: LumenSpacing.xs }) {
          Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
            .fontWeight(LumenTypography.semiboldWeight).fontColor(this.colors().label)
          if (this.description.length > 0) {
            Text(this.description).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.colors().description)
          }
          this.addon()
        }.layoutWeight(1).alignItems(HorizontalAlign.Start).hitTestBehavior(HitTestMode.None).accessibilityLevel('no-hide-descendants')
      }
      .width('100%').constraintSize({ minHeight: 44 }).alignItems(VerticalAlign.Top).padding(LumenSpacing.lg)
      .backgroundColor(this.colors().background).borderRadius(LumenRadius.lg)
      .borderWidth(this.colors().borderWidth).borderColor(this.colors().border).opacity(this.colors().opacity)
      .onAreaChange((_oldArea: Area, newArea: Area) => {
        this.cardWidth = lumenSelectionCardDimension(Number(newArea.width))
        this.cardHeight = lumenSelectionCardDimension(Number(newArea.height))
      })
    } else {
      LumenSelectionCardBody({
        label: this.label,
        description: this.description,
        icon: this.icon,
        variant: this.variant,
        inChoiceList: this.inChoiceList,
        selected: this.checked,
        invalid: this.hasError(),
        isDisabled: this.isDisabled,
        focused: this.focused,
        onCardResize: (width: number, height: number) => {
          this.cardWidth = width
          this.cardHeight = height
        },
        control: (): void => { this.arrangedControl() },
        addon: (): void => { this.addon() }
      })
    }
  }
}
