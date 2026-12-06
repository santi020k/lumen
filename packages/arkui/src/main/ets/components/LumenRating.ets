import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFormEditable, lumenRatingOptions, lumenRatingState } from './FormControls'
import { LumenIcon } from './LumenIcon'
import { createLumenRadioGroupFallback } from './Selection'
import { lumenDisabledOpacity } from './Styles'

/** Whole-star selection, including zero for unrated, with native radio semantics. */
@Component
export struct LumenRating {
  @Prop label: string = ''
  @Prop value: number = 0
  @Prop max: number = 5
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop unratedLabel: string = 'Unrated'
  formatLabel: (value: number, max: number) => string = (value: number, max: number) => `${value} of ${max}`
  onValueChange: (value: number) => void = (_value: number) => {}
  private readonly group: string = createLumenRadioGroupFallback()
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column({ space: LumenSpacing.xs }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.ink)
      Flex({ wrap: FlexWrap.Wrap }) {
        ForEach(lumenRatingOptions(this.max), (score: number) => {
          Stack() {
            Radio({ value: String(score), group: this.group })
              .checked(lumenRatingState(this.value, this.max).value === score)
              .radioStyle({ checkedBackgroundColor: Color.Transparent, uncheckedBorderColor: Color.Transparent,
                indicatorColor: Color.Transparent })
              .width(44)
              .height(44)
              .margin(0)
              .borderRadius(LumenRadius.sm)
              .borderWidth(lumenRatingState(this.value, this.max).value === score ? 2 : 0)
              .borderColor(this.lumenTheme.colors.brand)
              .enabled(lumenFormEditable(this.isDisabled, this.readOnly))
              .accessibilityText(score === 0 ? this.unratedLabel : this.formatLabel(score, lumenRatingState(this.value, this.max).max))
              .accessibilityDescription(this.label)
              .onChange((checked: boolean) => {
                if (checked && lumenFormEditable(this.isDisabled, this.readOnly) && score !== this.value) this.onValueChange(score)
              })
            LumenIcon({ name: score === 0 ? LumenIconName.X : LumenIconName.Star, iconSize: 24,
              tint: score > 0 && score <= lumenRatingState(this.value, this.max).value ? this.lumenTheme.colors.warning : this.lumenTheme.colors.inkMuted })
              .hitTestBehavior(HitTestMode.None)
          }
          .width(44)
          .height(44)
        }, (score: number) => String(score))
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
  }
}
