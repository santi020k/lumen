import { ApplicationStateChangeCallback, common } from '@kit.AbilityKit'
import { displaySync } from '@kit.ArkGraphics2D'
import { UIContext } from '@kit.ArkUI'
import { DotBatch, DotCanvasBox, DotLoop, DotScene, DotStage, dotStride, lumenDotShouldAnnounce } from './Dots'
import { lumenAnnounceFeedback } from './NativeFeedback'

/** Internal canvas and display clock behind the dot components. `DotLoop` makes every decision. */
export class DotCanvas implements DotStage {
  readonly context: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true))
  readonly loop: DotLoop
  box: DotCanvasBox = new DotCanvasBox(0, 0, 0, 1)
  /** Colors in the order of the scene's ink indexes. */
  inks: string[] = []
  private readonly onChanged: () => void
  private application: common.ApplicationContext | undefined = undefined
  private clock: displaySync.DisplaySync | undefined = undefined
  private ticking: boolean = false
  private ui: UIContext | undefined = undefined
  private readonly lifecycle: ApplicationStateChangeCallback = {
    onApplicationForeground: (): void => { this.loop.setForeground(true) },
    onApplicationBackground: (): void => { this.loop.setForeground(false) }
  }
  private readonly onFrame: (info: displaySync.IntervalInfo) => void = (info: displaySync.IntervalInfo): void => {
    this.loop.tick(info.timestamp / 1000000000)
  }

  constructor(scene: DotScene, onChanged: () => void = () => {}) {
    this.onChanged = onChanged
    this.loop = new DotLoop(scene, this)
  }

  attach(ui: UIContext): void {
    this.ui = ui
    try {
      const application = ui.getHostContext()?.getApplicationContext()
      application?.on('applicationStateChange', this.lifecycle)
      this.application = application
    } catch { console.warn('[LumenDots] Application lifecycle is unavailable.') }
  }

  detach(): void {
    this.loop.dispose()
    this.clock?.off('frame')
    this.clock = undefined
    const application = this.application
    this.application = undefined
    this.ui = undefined
    try { application?.off('applicationStateChange', this.lifecycle) }
    catch { console.warn('[LumenDots] Application listener cleanup failed.') }
  }

  changed(): void { this.onChanged() }

  start(drifting: boolean): void {
    const ui = this.ui
    if (ui === undefined) return
    const clock: displaySync.DisplaySync = this.clock ?? displaySync.create()
    if (this.clock === undefined) {
      clock.on('frame', this.onFrame)
      this.clock = clock
    }
    const rate: ExpectedFrameRateRange = { min: 0, max: 120, expected: drifting ? 30 : 120 }
    clock.setExpectedFrameRateRange(rate)
    if (this.ticking) return
    this.ticking = true
    ui.runScopedTask(() => { clock.start() })
  }

  stop(): void {
    this.ticking = false
    this.clock?.stop()
  }

  paint(batch: DotBatch): void {
    const context = this.context
    const scale = this.box.scale
    const bleed = this.box.bleed
    context.clearRect(0, 0, this.box.width, this.box.height)
    for (const group of batch.groups) {
      if (group.count === 0) continue
      const path = new Path2D()
      const values = group.values
      for (let at = 0; at < group.count * dotStride; at += dotStride) {
        const x = (values[at] + bleed) * scale
        const y = (values[at + 1] + bleed) * scale
        const radius = values[at + 2] * scale
        const flatness = values[at + 3]
        const angle = values[at + 4]
        path.moveTo(x + radius * Math.cos(angle), y + radius * Math.sin(angle))
        if (flatness === 1) path.arc(x, y, radius, angle, angle + Math.PI * 2)
        else path.ellipse(x, y, radius, radius * flatness, angle, 0, Math.PI * 2)
      }
      context.fillStyle = this.inks[group.ink]
      context.globalAlpha = group.alpha * batch.opacity
      context.fill(path)
    }
    context.globalAlpha = 1
  }
}

/** Speaks a label politely when it changes, never when it first appears. */
export class DotAnnouncer {
  private spoken: string = ''
  private timer: number = -1

  begin(label: string): void { this.spoken = label }

  change(label: string, ui: UIContext): void {
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      const changed = lumenDotShouldAnnounce(this.spoken, label)
      this.spoken = label
      if (changed) lumenAnnounceFeedback(label, ui.getHostContext()?.applicationInfo.name ?? '')
    }, 0)
  }

  end(): void { clearTimeout(this.timer) }
}
