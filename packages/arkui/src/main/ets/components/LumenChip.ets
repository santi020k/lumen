import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenChipRemoveLabel } from './Display'
import { LumenIcon } from './LumenIcon'
import { lumenDisabledOpacity } from './Styles'

/** Selection and removal are sibling native controls, never nested actions. */
@Component
export struct LumenChip {
  @Require @Prop label: string = ''
  @Prop selected: boolean | undefined = undefined
  @Prop isDisabled: boolean = false
  @Prop removeLabel: string = ''
  onPress?: () => void
  onRemove?: () => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder labelContent() {
    Text(this.label)
      .fontFamily(this.lumenTheme.fontFamily)
      .fontSize(LumenTypography.xsSize)
      .fontWeight(LumenTypography.semiboldWeight)
      .fontColor(this.selected ? this.lumenTheme.colors.brand : this.lumenTheme.colors.inkSoft)
  }

  build() {
    Row({ space: LumenSpacing.xs }) {
      if (this.onPress !== undefined && this.selected === undefined) {
        Button({ type: ButtonType.Normal }) { this.labelContent() }
          .constraintSize({ minHeight: 44 })
          .backgroundColor(Color.Transparent)
          .enabled(!this.isDisabled && this.label.trim().length > 0)
          .onClick(() => { if (!this.isDisabled && this.label.trim().length > 0) this.onPress?.() })
      } else if (this.onPress !== undefined) {
        Toggle({ type: ToggleType.Button, isOn: this.selected === true }) {
          this.labelContent()
        }
        .constraintSize({ minHeight: 32 })
        .backgroundColor(Color.Transparent)
        .selectedColor(Color.Transparent)
        .enabled(!this.isDisabled && this.label.trim().length > 0)
        .onChange((selected: boolean) => {
          if (!this.isDisabled && selected !== this.selected && this.label.trim().length > 0) this.onPress?.()
        })
      } else {
        this.labelContent()
      }
      if (this.onRemove !== undefined) {
        Button({ type: ButtonType.Normal }) {
          LumenIcon({ name: LumenIconName.X, iconSize: 14 })
        }
        .constraintSize({ minWidth: 44, minHeight: 44 })
        .backgroundColor(Color.Transparent)
        .accessibilityText(lumenChipRemoveLabel(this.label, this.removeLabel))
        .enabled(!this.isDisabled)
        .onClick(() => { if (!this.isDisabled) this.onRemove?.() })
      }
    }
    .constraintSize({ minHeight: 32 })
    .padding({ left: LumenSpacing.md, right: LumenSpacing.md })
    .backgroundColor(this.selected ? this.lumenTheme.colors.brandSoft : this.lumenTheme.colors.surfaceMuted)
    .border({ width: 1, color: this.selected ? this.lumenTheme.colors.brand : this.lumenTheme.colors.line })
    .borderRadius(LumenRadius.full)
    .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
  }
}
