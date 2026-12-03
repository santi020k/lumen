import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius } from '../tokens/Tokens.generated'
import { lumenIconButtonCanPress, lumenIconButtonLoadingLabel, lumenIconButtonMetrics } from './Icon'
import { LumenIcon } from './LumenIcon'
import { LumenSpinner } from './LumenSpinner'
import {
  LumenButtonIntent,
  LumenButtonTone,
  LumenControlSize,
  lumenButtonPalette,
  lumenDisabledOpacity
} from './Styles'

/** Icon-only native action with a required nonblank label and a minimum 44-vp target. */
@Component
export struct LumenIconButton {
  @Prop name: LumenIconName = LumenIconName.CircleQuestionMark
  @Require @Prop label: string = ''
  @Prop source: Resource | undefined = undefined
  @Prop intent: LumenButtonIntent = LumenButtonIntent.Quiet
  @Prop tone: LumenButtonTone | undefined = undefined
  @Prop controlSize: LumenControlSize = LumenControlSize.Md
  @Prop loading: boolean = false
  @Prop loadingLabel: string = 'Loading'
  @Prop isDisabled: boolean = false
  onPress: () => void = () => {
  }
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Button({ type: ButtonType.Normal, stateEffect: true }) {
      if (this.loading) {
        LumenSpinner({
          decorative: true,
          indicatorSize: lumenIconButtonMetrics(this.controlSize).iconSize,
          tint: lumenButtonPalette(this.lumenTheme.colors, this.intent, this.tone).foreground
        })
      } else {
        LumenIcon({
          name: this.name,
          source: this.source,
          iconSize: lumenIconButtonMetrics(this.controlSize).iconSize,
          tint: lumenButtonPalette(this.lumenTheme.colors, this.intent, this.tone).foreground
        })
      }
    }
    .width(lumenIconButtonMetrics(this.controlSize).targetSize)
    .height(lumenIconButtonMetrics(this.controlSize).targetSize)
    .backgroundColor(lumenButtonPalette(this.lumenTheme.colors, this.intent, this.tone).background)
    .borderRadius(LumenRadius.sm)
    .borderWidth(1)
    .borderColor(lumenButtonPalette(this.lumenTheme.colors, this.intent, this.tone).border)
    .enabled(lumenIconButtonCanPress(this.label, this.isDisabled, this.loading))
    .opacity(lumenIconButtonCanPress(this.label, this.isDisabled, this.loading) ? 1 : lumenDisabledOpacity)
    .accessibilityText(this.label)
    .accessibilityDescription(this.loading ? lumenIconButtonLoadingLabel(this.loadingLabel) : '')
    .onClick(() => {
      if (lumenIconButtonCanPress(this.label, this.isDisabled, this.loading)) {
        this.onPress()
      }
    })
  }
}
