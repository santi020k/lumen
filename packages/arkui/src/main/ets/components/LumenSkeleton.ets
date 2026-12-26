import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSkeletonPattern, LumenSkeletonShape, lumenSkeletonAccessibilityLevel,
  lumenSkeletonGrid, lumenSkeletonMetrics, lumenSkeletonUsesDots } from './Foundations'
import { lumenColorWithAlpha } from './Styles'

@Component
struct SkeletonDots {
  @Prop @Watch('paint') ink: string = ''
  private context: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true))

  private paint(): void {
    const context = this.context
    const grid = lumenSkeletonGrid(context.width, context.height)
    context.clearRect(0, 0, context.width, context.height)
    const dots = new Path2D()
    for (let row = 0; row < grid.rows; row++) {
      const y = grid.top + row * grid.pitch
      for (let column = 0; column < grid.columns; column++) {
        const x = grid.left + column * grid.pitch
        dots.moveTo(x + 1.15, y)
        dots.arc(x, y, 1.15, 0, Math.PI * 2)
      }
    }
    context.fillStyle = this.ink
    context.fill(dots)
  }

  build() {
    Canvas(this.context)
      .width('100%').height('100%')
      .accessibilityLevel('no')
      .hitTestBehavior(HitTestMode.None)
      .onReady(() => { this.paint() })
      .onAreaChange(() => { this.paint() })
  }
}

/** Static loading placeholder. A nonblank label exposes one accessible loading description. */
@Component
export struct LumenSkeleton {
  @Prop blockWidth: number = 0
  @Prop blockHeight: number = 16
  @Prop shape: LumenSkeletonShape = LumenSkeletonShape.Text
  @Prop pattern: LumenSkeletonPattern = LumenSkeletonPattern.Theme
  @Prop label: string = ''
  @Prop loadingLabel: string = 'Loading'
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Row() {
      if (lumenSkeletonUsesDots(this.pattern, this.lumenTheme.dots)) {
        SkeletonDots({ ink: lumenColorWithAlpha(this.lumenTheme.colors.inkMuted, 0.5) })
      }
    }
    .width(lumenSkeletonMetrics(this.blockWidth, this.blockHeight, this.shape).width)
    .height(lumenSkeletonMetrics(this.blockWidth, this.blockHeight, this.shape).height)
    .borderRadius(lumenSkeletonMetrics(this.blockWidth, this.blockHeight, this.shape).radius)
    .clip(true)
    .backgroundColor(lumenSkeletonUsesDots(this.pattern, this.lumenTheme.dots)
      ? Color.Transparent : lumenColorWithAlpha(this.lumenTheme.colors.surfaceStrong, 0.72))
    .accessibilityLevel(lumenSkeletonAccessibilityLevel(this.label))
    .accessibilityText(this.label)
    .accessibilityDescription(this.loadingLabel)
  }
}
