import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { lumenProgressLabel, lumenProgressValue } from './Progress'

/** Determinate native progress with the same value and maximum for drawing and accessibility. */
@Component
export struct LumenProgress {
  @Prop value: number = 0
  @Prop max: number = 100
  @Prop label: string = 'Progress'
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private progressOptions(): ProgressOptions<ProgressType.Linear> {
    const progress = lumenProgressValue(this.value, this.max)
    return { value: progress.value, total: progress.max, type: ProgressType.Linear }
  }

  build() {
    Progress(this.progressOptions())
      .width('100%')
      .height(LumenSpacing.sm)
      .style({ strokeWidth: LumenSpacing.sm, enableSmoothEffect: false })
      .color(this.lumenTheme.colors.brandSolid)
      .backgroundColor(this.lumenTheme.colors.surfaceStrong)
      .accessibilityLevel('yes')
      .accessibilityText(lumenProgressLabel(this.label))
  }
}
