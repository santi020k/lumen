import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { lumenSpinnerColor, lumenSpinnerLabel, lumenSpinnerSize } from './Foundations'

/** Native indeterminate activity. Set decorative only when a parent already announces loading. */
@Component
export struct LumenSpinner {
  @Prop indicatorSize: number = LumenSpacing.xl
  @Prop tint: string = ''
  @Prop label: string = 'Loading'
  @Prop decorative: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    LoadingProgress()
      .width(lumenSpinnerSize(this.indicatorSize))
      .height(lumenSpinnerSize(this.indicatorSize))
      .color(lumenSpinnerColor(this.lumenTheme.colors, this.tint))
      .accessibilityText(lumenSpinnerLabel(this.label))
      .accessibilityLevel(this.decorative ? 'no' : 'yes')
  }
}
