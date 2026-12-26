import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { DotAnnouncer, DotCanvas } from './DotCanvas'
import { LumenDotStatusPattern } from './DotModel'
import { DotStatusScene, LumenDotStatusSize, LumenDotStatusState, LumenDotStatusTone, lumenDotAccessibilityLevel,
  lumenDotCanvasBox, lumenDotStatusColor, lumenDotStatusSize } from './Dots'

/**
 * A loader whose dots become the check or the cross. It is decorative without a label; with one, a new
 * label is announced politely. API12 has no inherited foreground or system reduced-motion query, so the
 * Inherit tone uses currentColor and falls back to theme ink, and hosts pass their motion preference.
 * reducedMotion defaults true.
 */
@Component
export struct LumenDotStatus {
  @Prop @Watch('changeStatus') status: LumenDotStatusState = LumenDotStatusState.Pending
  @Prop @Watch('changeLabel') label: string = ''
  @Prop @Watch('arrange') pattern: LumenDotStatusPattern = LumenDotStatusPattern.Ripple
  @Prop @Watch('arrange') statusSize: LumenDotStatusSize = LumenDotStatusSize.Md
  @Prop @Watch('recolor') tone: LumenDotStatusTone = LumenDotStatusTone.Semantic
  @Prop @Watch('recolor') currentColor: string = ''
  @Prop @Watch('changeMotion') reducedMotion: boolean = true
  @StorageProp('lumenTheme') @Watch('recolor') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  private scene: DotStatusScene = new DotStatusScene()
  private canvas: DotCanvas = new DotCanvas(this.scene)
  private announcer: DotAnnouncer = new DotAnnouncer()

  aboutToAppear(): void {
    this.scene.begin(this.status)
    this.announcer.begin(this.label)
    this.canvas.attach(this.getUIContext())
    this.changeMotion()
    this.recolor()
    this.arrange()
  }
  aboutToDisappear(): void {
    this.announcer.end()
    this.canvas.detach()
  }

  private changeStatus(): void {
    this.scene.setStatus(this.status)
    this.recolor()
  }
  private changeLabel(): void { this.announcer.change(this.label, this.getUIContext()) }
  private changeMotion(): void { this.canvas.loop.setStill(this.reducedMotion) }
  private recolor(): void {
    this.canvas.inks = [lumenDotStatusColor(this.lumenTheme.colors, this.status, this.tone, this.currentColor)]
    this.canvas.loop.wake()
  }
  private arrange(): void {
    const side = lumenDotStatusSize(this.statusSize)
    this.scene.layout(this.pattern, this.statusSize)
    this.canvas.box = lumenDotCanvasBox(side, side, 0, 1)
    this.canvas.loop.wake()
  }

  build() {
    Canvas(this.canvas.context)
      .width(lumenDotStatusSize(this.statusSize))
      .height(lumenDotStatusSize(this.statusSize))
      .hitTestBehavior(HitTestMode.None)
      .accessibilityText(this.label.trim())
      .accessibilityLevel(lumenDotAccessibilityLevel(this.label))
      .onReady(() => { this.canvas.loop.setReady() })
      .onVisibleAreaChange([0, 1], (_visible: boolean, ratio: number) => { this.canvas.loop.setVisible(ratio > 0) })
  }
}
