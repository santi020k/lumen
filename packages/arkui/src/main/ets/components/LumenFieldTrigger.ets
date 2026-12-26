import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldFrame, LumenFieldVariant, lumenFieldFrame, lumenFieldUsesDefaultControl } from './FormAppearance'
import { LumenButton } from './LumenButton'
import { LumenFieldInsideLabel } from './LumenFieldInsideLabel'
import { LumenIcon } from './LumenIcon'
import { LumenButtonIntent, lumenActionShouldNotify, lumenDisabledOpacity } from './Styles'

/**
 * Internal opener of the fields that choose a value in a sheet. The default look is the standard
 * secondary button; every other look draws the same frame as the text fields around it.
 */
@Component
export struct LumenFieldTrigger {
  @Prop value: string = ''
  @Prop showsPlaceholder: boolean = false
  @Prop label: string = ''
  /** The accessible description: the label, then any supporting or error message. */
  @Prop context: string = ''
  @Prop iconName: LumenIconName = LumenIconName.ChevronDown
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelInside: boolean = false
  @Prop inFieldSet: boolean = false
  @Prop invalid: boolean = false
  @Prop isDisabled: boolean = false
  onPress: () => void = () => {}
  onFocusChange: (focused: boolean) => void = (_focused: boolean) => {}
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private frame(): LumenFieldFrame {
    return lumenFieldFrame(this.lumenTheme.colors, {
      variant: this.fieldVariant,
      frameless: this.inFieldSet,
      labelInside: this.labelInside,
      invalid: this.invalid,
      focused: this.focused,
      restBorder: this.lumenTheme.colors.inkMuted,
      minHeight: 44,
      horizontalPadding: LumenSpacing.md,
      verticalPadding: LumenSpacing.sm
    })
  }

  private updateFocus(focused: boolean): void {
    this.focused = focused
    this.onFocusChange(focused)
  }

  build() {
    if (lumenFieldUsesDefaultControl(this.fieldVariant, this.labelInside, this.inFieldSet)) {
      LumenButton({
        label: this.value,
        intent: LumenButtonIntent.Secondary,
        isDisabled: this.isDisabled,
        onPress: () => this.onPress()
      })
        .accessibilityDescription(this.context)
    } else {
      Button({ type: ButtonType.Normal, stateEffect: true }) {
        Stack({ alignContent: Alignment.TopStart }) {
          Row({ space: LumenSpacing.sm }) {
            Text(this.value)
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.mdSize)
              .fontColor(this.showsPlaceholder ? this.lumenTheme.colors.inkMuted : this.lumenTheme.colors.ink)
              .textAlign(TextAlign.Start)
              .layoutWeight(1)
            LumenIcon({ name: this.iconName, iconSize: 16, tint: this.lumenTheme.colors.inkMuted })
          }
          .width('100%')
          .constraintSize({ minHeight: this.frame().minHeight - this.frame().sideWidth - this.frame().bottomWidth })
          .padding({
            left: this.frame().horizontalPadding,
            right: this.frame().horizontalPadding,
            top: this.frame().topPadding,
            bottom: this.frame().bottomPadding
          })
          if (this.labelInside) {
            LumenFieldInsideLabel({ label: this.label, inset: this.frame().horizontalPadding })
          }
        }
        .width('100%')
      }
      .width('100%')
      .padding(0)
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
      .enabled(!this.isDisabled)
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
      .accessibilityText(this.value)
      .accessibilityDescription(this.context)
      .onFocus(() => this.updateFocus(true))
      .onBlur(() => this.updateFocus(false))
      .onClick(() => {
        if (lumenActionShouldNotify(this.isDisabled)) this.onPress()
      })
    }
  }
}
