import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { DotCanvas } from './DotCanvas'
import { DotRect } from './DotModel'
import { DotCanvasBox, DotFieldScene, DotPress, LumenDotDensity, LumenDotTone, lumenDotCanvasBox,
  lumenDotInks } from './Dots'
import { LumenSurfaceRadius, lumenSurfaceRadius } from './Styles'

/**
 * A lattice of dots with a slow wave through it, behind its content. While calm, dots fade out around
 * the frame of the content, so give the content its natural size. A press sends a ripple and a mouse
 * pushes the dots; both only watch, so controls and scrolling keep working. Without content it is a
 * plain lattice; fillsParent then makes it a background. API12 has no system reduced-motion query;
 * reducedMotion defaults true.
 */
@Component
export struct LumenDotField {
  @Prop @Watch('arrange') density: LumenDotDensity = LumenDotDensity.Medium
  @Prop @Watch('recolor') tone: LumenDotTone = LumenDotTone.Brand
  @Prop @Watch('arrange') calm: boolean = true
  @Prop @Watch('changeInteraction') interactive: boolean = true
  @Prop fillsParent: boolean = false
  @Prop @Watch('changeInteraction') reducedMotion: boolean = true
  @StorageProp('lumenTheme') @Watch('recolor') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @State private box: DotCanvasBox = new DotCanvasBox(0, 0, 0, 1)
  private fieldWidth: number = 0
  private fieldHeight: number = 0
  private quiet: DotRect[] = []
  private press: DotPress = new DotPress()
  private scene: DotFieldScene = new DotFieldScene()
  private canvas: DotCanvas = new DotCanvas(this.scene)

  aboutToAppear(): void {
    this.canvas.attach(this.getUIContext())
    this.changeInteraction()
    this.recolor()
  }
  aboutToDisappear(): void { this.canvas.detach() }

  private reacts(): boolean { return this.interactive && !this.reducedMotion }
  private changeInteraction(): void {
    this.press.cancel()
    if (!this.reacts()) this.scene.stopHover()
    this.canvas.loop.setStill(this.reducedMotion)
  }
  private recolor(): void {
    this.canvas.inks = lumenDotInks(this.lumenTheme.colors, this.tone)
    this.canvas.loop.wake()
  }
  private measured(area: Area): void {
    this.fieldWidth = Number(area.width)
    this.fieldHeight = Number(area.height)
    this.arrange()
  }
  private measuredContent(area: Area): void {
    const left = Number(area.position.x ?? 0)
    const top = Number(area.position.y ?? 0)
    const width = Number(area.width)
    const height = Number(area.height)
    const frame: DotRect = { bottom: top + height, left: left, right: left + width, top: top }
    this.quiet = width > 0 && height > 0 ? [frame] : []
    this.arrange()
  }
  private arrange(): void {
    this.scene.layout(this.fieldWidth, this.fieldHeight, this.density, this.calm ? this.quiet : [])
    this.box = lumenDotCanvasBox(this.fieldWidth, this.fieldHeight, 0, this.getUIContext().vp2px(1))
    this.canvas.box = this.box
    this.canvas.loop.wake()
  }
  private touched(event: TouchEvent): void {
    if (!this.reacts()) return
    const touch = event.changedTouches[0]
    if (touch === undefined || event.touches.length > 1 || event.type === TouchType.Cancel) {
      this.press.cancel()
    } else if (event.type === TouchType.Down) {
      this.press.down(touch.x, touch.y)
    } else if (event.type === TouchType.Move) {
      this.press.move(touch.x, touch.y)
    } else if (event.type === TouchType.Up && this.press.up(touch.x, touch.y)) {
      this.scene.press(touch.x, touch.y)
      this.canvas.loop.wake()
    }
  }
  private pointed(event: MouseEvent): void {
    if (!this.reacts() || event.action !== MouseAction.Move) return
    this.scene.hover(event.x, event.y)
    this.canvas.loop.wake()
  }

  build() {
    Column() {
      if (this.box.width > 0) {
        Canvas(this.canvas.context)
          .width(this.box.width)
          .height(this.box.height)
          .position({ x: 0, y: 0 })
          .scale({ x: 1 / this.box.scale, y: 1 / this.box.scale, centerX: 0, centerY: 0 })
          .hitTestBehavior(HitTestMode.None)
          .accessibilityLevel('no')
          .onReady(() => { this.canvas.loop.setReady() })
      }
      Column() { this.content() }
        .onAreaChange((_old: Area, area: Area) => { this.measuredContent(area) })
    }
    .width('100%')
    .constraintSize({ minHeight: this.fillsParent ? '100%' : 192 })
    .justifyContent(FlexAlign.Center)
    .borderRadius(this.fillsParent ? 0 : lumenSurfaceRadius(LumenSurfaceRadius.Lg))
    .clip(true)
    .hitTestBehavior(HitTestMode.Transparent)
    .onAreaChange((_old: Area, area: Area) => { this.measured(area) })
    .onTouch((event: TouchEvent) => { this.touched(event) })
    .onMouse((event: MouseEvent) => { this.pointed(event) })
    .onHover((inside: boolean) => { if (!inside) this.scene.stopHover() })
    .onVisibleAreaChange([0, 1], (_visible: boolean, ratio: number) => { this.canvas.loop.setVisible(ratio > 0) })
  }
}
