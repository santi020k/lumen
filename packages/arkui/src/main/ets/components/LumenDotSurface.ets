import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { DotAnnouncer, DotCanvas } from './DotCanvas'
import { DotCanvasBox, DotSurfaceScene, LumenDotSurfaceStatus, LumenDotTone, lumenDotCanvasBox,
  lumenDotContentAccessibilityLevel, lumenDotContentFade, lumenDotInks, lumenDotSurfaceAccessibilityLevel,
  lumenDotSurfaceAccessibilityText } from './Dots'
import { LumenSurfaceRadius, lumenSurfaceRadius } from './Styles'

/**
 * A surface that comes apart into dots while it is pending and settles into its content. It takes the
 * size of its content in every status, so pass a placeholder of the final size while there is no data.
 * Hidden content can't be reached by touch, focus or assistive technology. Set cornerRadius to the
 * radius of the content. API12 has no system reduced-motion query; reducedMotion defaults true.
 */
@Component
export struct LumenDotSurface {
  @Prop @Watch('changeStatus') status: LumenDotSurfaceStatus = LumenDotSurfaceStatus.Pending
  @Prop @Watch('changeLabel') label: string = ''
  @Prop @Watch('recolor') tone: LumenDotTone = LumenDotTone.Brand
  @Prop @Watch('arrange') cornerRadius: LumenSurfaceRadius = LumenSurfaceRadius.Lg
  @Prop @Watch('changeMotion') reducedMotion: boolean = true
  @StorageProp('lumenTheme') @Watch('recolor') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @State private shown: boolean = false
  @State private box: DotCanvasBox = new DotCanvasBox(0, 0, 0, 1)
  private surfaceWidth: number = 0
  private surfaceHeight: number = 0
  private scene: DotSurfaceScene = new DotSurfaceScene()
  private canvas: DotCanvas = new DotCanvas(this.scene, () => { this.shown = this.scene.showsContent })
  private announcer: DotAnnouncer = new DotAnnouncer()

  aboutToAppear(): void {
    this.scene.begin(this.status)
    this.shown = this.scene.showsContent
    this.announcer.begin(this.label)
    this.canvas.attach(this.getUIContext())
    this.changeMotion()
    this.recolor()
  }
  aboutToDisappear(): void {
    this.announcer.end()
    this.canvas.detach()
  }

  private changeStatus(): void {
    this.scene.setStatus(this.status)
    this.shown = this.scene.showsContent
    this.canvas.loop.wake()
  }
  private changeLabel(): void { this.announcer.change(this.label, this.getUIContext()) }
  private changeMotion(): void { this.canvas.loop.setStill(this.reducedMotion) }
  private recolor(): void {
    this.canvas.inks = lumenDotInks(this.lumenTheme.colors, this.tone)
    this.canvas.loop.wake()
  }
  private measured(area: Area): void {
    this.surfaceWidth = Number(area.width)
    this.surfaceHeight = Number(area.height)
    this.arrange()
  }
  private arrange(): void {
    this.scene.layout(this.surfaceWidth, this.surfaceHeight, lumenSurfaceRadius(this.cornerRadius))
    this.box = lumenDotCanvasBox(this.surfaceWidth, this.surfaceHeight, 0.2, this.getUIContext().vp2px(1))
    this.canvas.box = this.box
    this.canvas.loop.wake()
  }

  build() {
    Column() {
      Column() { this.content() }
        .opacity(this.shown ? 1 : 0)
        .animation({ duration: lumenDotContentFade(this.shown, this.reducedMotion), curve: Curve.Ease })
        .visibility(this.shown ? Visibility.Visible : Visibility.Hidden)
        .hitTestBehavior(this.shown ? HitTestMode.Default : HitTestMode.None)
        .accessibilityLevel(lumenDotContentAccessibilityLevel(this.shown))
        .onAreaChange((_old: Area, area: Area) => { this.measured(area) })
      if (this.box.width > 0) {
        Canvas(this.canvas.context)
          .width(this.box.width)
          .height(this.box.height)
          .position({ x: -this.box.bleed, y: -this.box.bleed })
          .scale({ x: 1 / this.box.scale, y: 1 / this.box.scale, centerX: 0, centerY: 0 })
          .hitTestBehavior(HitTestMode.None)
          .accessibilityLevel('no')
          .onReady(() => { this.canvas.loop.setReady() })
      }
    }
    .accessibilityGroup(!this.shown)
    .accessibilityText(lumenDotSurfaceAccessibilityText(this.shown, this.label))
    .accessibilityLevel(lumenDotSurfaceAccessibilityLevel(this.shown, this.label))
    .onVisibleAreaChange([0, 1], (_visible: boolean, ratio: number) => { this.canvas.loop.setVisible(ratio > 0) })
  }
}
