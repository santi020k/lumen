import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFormMessage, lumenFormOptions, lumenFormSelection } from './FormControls'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenIcon } from './LumenIcon'
import { LumenSelectionCardBody } from './LumenSelectionCardBody'
import { createLumenRadioGroupFallback, lumenRadioGroupName } from './Selection'
import { LumenRadioCardOption, LumenSelectionCardColors, LumenSelectionCardLayout, LumenSelectionCardRegion,
  LumenSelectionCardVariant, LumenSelectionOrientation, lumenSelectionCardColors, lumenSelectionCardDimension,
  lumenSelectionCardLayout, lumenSelectionCardRegion } from './SelectionCards'

@Component
struct LumenRadioCardItem {
  @Prop option: LumenRadioCardOption = { value: '', label: '' }
  @Prop group: string = ''
  @Prop context: string = ''
  @Prop selected: boolean = false
  @Prop variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline
  @Prop invalid: boolean = false
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop inChoiceList: boolean = false
  onSelect: (value: string) => void = (_value: string) => {}
  @State private focused: boolean = false
  @State private cardWidth: number = 44
  @State private cardHeight: number = 44
  @State private controlX: number = 0
  @State private controlY: number = 0
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private disabled(): boolean { return this.isDisabled || (this.option.disabled ?? false) }
  private region(): LumenSelectionCardRegion {
    return lumenSelectionCardRegion(this.controlX, this.controlY, this.cardWidth, this.cardHeight)
  }
  private colors(): LumenSelectionCardColors {
    return lumenSelectionCardColors(this.lumenTheme.colors, this.selected, this.variant, this.invalid, this.disabled(), this.focused, this.inChoiceList)
  }

  @Builder
  arrangedControl() {
    Radio({ value: this.option.value, group: this.group })
      .checked(this.selected).width(18).height(18).margin(0)
      .radioStyle({ checkedBackgroundColor: this.colors().indicatorBackground,
        uncheckedBorderColor: this.colors().indicatorBorder, indicatorColor: this.colors().indicatorForeground })
      .responseRegion({ x: this.region().x, y: this.region().y, width: this.region().width, height: this.region().height })
      .enabled(!this.disabled() && !this.readOnly)
      .accessibilityText(this.option.label).accessibilityDescription(`${this.option.description ?? ''}. ${this.context}`)
      .onFocus(() => { this.focused = true }).onBlur(() => { this.focused = false })
      .onChange((checked: boolean) => { if (checked && !this.selected && !this.disabled() && !this.readOnly) this.onSelect(this.option.value) })
      .onAreaChange((_oldArea: Area, newArea: Area) => {
        this.controlX = Number(newArea.position.x)
        this.controlY = Number(newArea.position.y)
      })
  }

  build() {
    if (lumenSelectionCardLayout(this.variant, this.inChoiceList) === LumenSelectionCardLayout.Card) {
      Row({ space: LumenSpacing.sm }) {
        Radio({ value: this.option.value, group: this.group })
          .checked(this.selected).width(18).height(18).margin(0)
          .radioStyle({ checkedBackgroundColor: this.colors().indicatorBackground,
            uncheckedBorderColor: this.colors().border, indicatorColor: this.colors().indicatorForeground })
          .responseRegion({ x: -LumenSpacing.lg, y: -LumenSpacing.lg, width: this.cardWidth, height: this.cardHeight })
          .enabled(!this.disabled() && !this.readOnly)
          .accessibilityText(this.option.label).accessibilityDescription(`${this.option.description ?? ''}. ${this.context}`)
          .onFocus(() => { this.focused = true }).onBlur(() => { this.focused = false })
          .onChange((checked: boolean) => { if (checked && !this.selected && !this.disabled() && !this.readOnly) this.onSelect(this.option.value) })
        if (this.option.icon !== undefined) {
          LumenIcon({ name: this.option.icon, iconSize: 20, tint: this.colors().description })
            .hitTestBehavior(HitTestMode.None).accessibilityLevel('no-hide-descendants')
        }
        Column({ space: LumenSpacing.xs }) {
          Text(this.option.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize)
            .fontWeight(LumenTypography.semiboldWeight).fontColor(this.colors().label)
          if ((this.option.description ?? '').length > 0) {
            Text(this.option.description ?? '').fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.colors().description)
          }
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
        label: this.option.label,
        description: this.option.description ?? '',
        icon: this.option.icon,
        variant: this.variant,
        inChoiceList: this.inChoiceList,
        selected: this.selected,
        invalid: this.invalid,
        isDisabled: this.disabled(),
        focused: this.focused,
        onCardResize: (width: number, height: number) => {
          this.cardWidth = width
          this.cardHeight = height
        },
        control: (): void => { this.arrangedControl() }
      })
    }
  }
}

@Component
export struct LumenRadioCardGroup {
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop groupName: string = ''
  @Prop value: string = ''
  @Prop options: LumenRadioCardOption[] = []
  @Prop variant: LumenSelectionCardVariant = LumenSelectionCardVariant.Outline
  @Prop orientation: LumenSelectionOrientation = LumenSelectionOrientation.Vertical
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  /** Draws the options as rows of the `LumenChoiceList` around them. Its legend replaces the visible label. */
  @Prop inChoiceList: boolean = false
  onValueChange: (value: string) => void = (_value: string) => {}
  private readonly fallbackGroup: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private validatedOptions(): LumenRadioCardOption[] { lumenFormOptions(this.options); return this.options }
  private select(value: string): void {
    if (lumenFormSelection(this.value, value, this.options, this.isDisabled, this.readOnly)) this.onValueChange(value)
  }
  @Builder
  optionControl(option: LumenRadioCardOption) {
    LumenRadioCardItem({ option, group: lumenRadioGroupName(this.groupName, this.fallbackGroup), selected: this.value === option.value,
      context: `${this.label}. ${lumenFormMessage(this.description, this.errorMessage)}`, variant: this.variant, invalid: this.errorMessage.length > 0,
      isDisabled: this.isDisabled, readOnly: this.readOnly, inChoiceList: this.inChoiceList, onSelect: (value: string) => this.select(value) })
  }

  build() {
    if (this.inChoiceList) {
      Column({ space: 1 }) {
        ForEach(this.validatedOptions(), (option: LumenRadioCardOption) => { this.optionControl(option) }, (option: LumenRadioCardOption) => option.value)
        if (lumenFormMessage(this.description, this.errorMessage).length > 0) {
          Column() {
            if (this.errorMessage.length > 0) {
              LumenFormStatus({ message: this.errorMessage, isError: true })
            } else {
              Text(this.description).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkSoft)
            }
          }.width('100%').alignItems(HorizontalAlign.Start).padding(LumenSpacing.lg).backgroundColor(this.lumenTheme.colors.surface)
        }
      }.width('100%')
        .accessibilityLevel('yes').accessibilityText(this.label)
        .accessibilityDescription(lumenFormMessage(this.description, this.errorMessage))
    } else {
      Column({ space: LumenSpacing.xs }) {
        Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger : this.lumenTheme.colors.ink)
        LumenFieldGroup({ description: this.description, errorMessage: this.errorMessage }) {
          if (lumenSelectionCardLayout(this.variant, false) === LumenSelectionCardLayout.Chip) {
            Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(LumenSpacing.sm), cross: LengthMetrics.vp(LumenSpacing.sm) } }) {
              ForEach(this.validatedOptions(), (option: LumenRadioCardOption) => { this.optionControl(option) }, (option: LumenRadioCardOption) => option.value)
            }.width('100%')
          } else if (this.orientation === LumenSelectionOrientation.Horizontal) {
            Flex({ wrap: FlexWrap.Wrap }) {
              ForEach(this.validatedOptions(), (option: LumenRadioCardOption) => {
                Row() { this.optionControl(option) }.width('48%').constraintSize({ minWidth: 240, maxWidth: '100%' }).margin({ right: LumenSpacing.md, bottom: LumenSpacing.md })
              }, (option: LumenRadioCardOption) => option.value)
            }.width('100%')
          } else {
            Column({ space: LumenSpacing.md }) {
              ForEach(this.validatedOptions(), (option: LumenRadioCardOption) => { this.optionControl(option) }, (option: LumenRadioCardOption) => option.value)
            }.width('100%')
          }
        }
      }.width('100%').alignItems(HorizontalAlign.Start)
        .accessibilityLevel('yes').accessibilityText(this.label)
        .accessibilityDescription(lumenFormMessage(this.description, this.errorMessage))
    }
  }
}
