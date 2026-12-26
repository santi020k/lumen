import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenFieldFrame, LumenFieldVariant, lumenSearchFieldFrame } from './FormAppearance'
import { lumenFormEditable } from './FormControls'
import { LumenFormInput } from './LumenFormInput'
import { LumenIcon } from './LumenIcon'
import { LumenIconButton } from './LumenIconButton'

/** One native editor and a separately named, minimum-44-vp clear action. */
@Component
export struct LumenSearchField {
  @Prop value: string = ''
  @Prop label: string = 'Search'
  @Prop placeholder: string = ''
  @Prop clearLabel: string = 'Clear search'
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop focusOnAppear: boolean = false
  /** Every look but `Outline` draws one frame around the icon, the input and the clear action. */
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  onValueChange: (value: string) => void = (_value: string) => {}
  onSubmit: (value: string) => void = (_value: string) => {}
  onInputFocus: () => void = () => {}
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private frame(): LumenFieldFrame {
    return lumenSearchFieldFrame(this.lumenTheme.colors, this.fieldVariant, this.focused)
  }

  build() {
    Row({ space: LumenSpacing.xs }) {
      LumenIcon({ name: LumenIconName.Search, tint: this.lumenTheme.colors.inkMuted })
      LumenFormInput({
        value: this.value,
        label: this.label,
        placeholder: this.placeholder,
        isDisabled: this.isDisabled,
        readOnly: this.readOnly,
        focusOnAppear: this.focusOnAppear,
        onValueChange: this.onValueChange,
        onSubmit: this.onSubmit,
        frameless: this.fieldVariant !== LumenFieldVariant.Outline,
        horizontalInset: this.fieldVariant === LumenFieldVariant.Outline ? LumenSpacing.md : LumenSpacing.sm,
        onInputFocus: () => {
          this.focused = true
          this.onInputFocus()
        },
        onInputBlur: () => { this.focused = false }
      })
        .layoutWeight(1)
      if (this.value.length > 0) {
        LumenIconButton({
          name: LumenIconName.X,
          label: this.clearLabel,
          isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly),
          onPress: () => {
            if (lumenFormEditable(this.isDisabled, this.readOnly) && this.value.length > 0) this.onValueChange('')
          }
        })
      }
    }
    .width('100%')
    .padding({
      left: this.frame().horizontalPadding,
      right: Math.min(LumenSpacing.xs, this.frame().horizontalPadding),
      top: this.frame().topPadding,
      bottom: this.frame().bottomPadding
    })
    .backgroundColor(this.frame().background)
    .border({
      width: {
        top: this.frame().sideWidth,
        right: this.frame().sideWidth,
        bottom: this.frame().bottomWidth,
        left: this.frame().sideWidth
      },
      color: {
        top: this.frame().sideColor,
        right: this.frame().sideColor,
        bottom: this.frame().bottomColor,
        left: this.frame().sideColor
      }
    })
    .borderRadius(this.frame().radius)
  }
}
