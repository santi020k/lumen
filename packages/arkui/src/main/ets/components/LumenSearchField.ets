import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'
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
  onValueChange: (value: string) => void = (_value: string) => {}
  onSubmit: (value: string) => void = (_value: string) => {}
  onInputFocus: () => void = () => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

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
        onInputFocus: this.onInputFocus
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
    .padding({ left: LumenSpacing.sm, right: LumenSpacing.xs })
    .backgroundColor(this.lumenTheme.colors.surface)
    .borderRadius(LumenRadius.sm)
  }
}
