import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenTypography } from '../tokens/Tokens.generated'
import { lumenFieldInsideLabelLineHeight, lumenFieldInsideLabelTop } from './FormAppearance'
import { lumenDisabledOpacity } from './Styles'

/**
 * Internal caption over the space a field reserves inside its frame. The native control keeps the
 * whole hit area and already carries the label for assistive technology.
 */
@Component
export struct LumenFieldInsideLabel {
  @Prop label: string = ''
  @Prop inset: number = 0
  @Prop isDisabled: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Text(this.label)
      .width('100%')
      .padding({ left: this.inset, right: this.inset, top: lumenFieldInsideLabelTop })
      .fontFamily(this.lumenTheme.fontFamily)
      .fontSize(LumenTypography.xsSize)
      .fontWeight(LumenTypography.mediumWeight)
      .lineHeight(lumenFieldInsideLabelLineHeight)
      .fontColor(this.lumenTheme.colors.inkMuted)
      .maxLines(1)
      .textOverflow({ overflow: TextOverflow.Ellipsis })
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
      .hitTestBehavior(HitTestMode.None)
      .accessibilityLevel('no')
  }
}
