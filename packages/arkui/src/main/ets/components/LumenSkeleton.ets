import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSkeletonShape, lumenSkeletonAccessibilityLevel, lumenSkeletonMetrics } from './Foundations'
import { lumenColorWithAlpha } from './Styles'

/** Static loading placeholder. A nonblank label exposes one accessible loading description. */
@Component
export struct LumenSkeleton {
  @Prop blockWidth: number = 0
  @Prop blockHeight: number = 16
  @Prop shape: LumenSkeletonShape = LumenSkeletonShape.Text
  @Prop label: string = ''
  @Prop loadingLabel: string = 'Loading'
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Row()
      .width(lumenSkeletonMetrics(this.blockWidth, this.blockHeight, this.shape).width)
      .height(lumenSkeletonMetrics(this.blockWidth, this.blockHeight, this.shape).height)
      .borderRadius(lumenSkeletonMetrics(this.blockWidth, this.blockHeight, this.shape).radius)
      .backgroundColor(lumenColorWithAlpha(this.lumenTheme.colors.surfaceStrong, 0.72))
      .accessibilityLevel(lumenSkeletonAccessibilityLevel(this.label))
      .accessibilityText(this.label)
      .accessibilityDescription(this.loadingLabel)
  }
}
