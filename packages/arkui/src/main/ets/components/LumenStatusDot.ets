import { curves } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenStatusDotTone, lumenStatusDotColor, lumenStatusDotShouldPulse } from './EverydayDisplay'

/**
 * API12 has no inherited foreground or system reduced-motion query. Current uses currentColor,
 * falling back to theme ink. Hosts must provide their motion preference; reducedMotion defaults true.
 */
@Component
export struct LumenStatusDot {
  @Prop tone: LumenStatusDotTone = LumenStatusDotTone.Current
  @Prop currentColor: string = ''
  @Prop label: string = ''
  @Prop @Watch('updatePulse') pulse: boolean = false
  @Prop @Watch('updatePulse') reducedMotion: boolean = true
  @State private ringScale: number = 1
  @State private ringOpacity: number = 0
  private visible: boolean = false
  private mounted: boolean = false
  private running: boolean = false
  private startTimer: number = -1
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  aboutToAppear(): void { this.mounted = true }
  aboutToDisappear(): void { this.mounted = false; this.visible = false; this.updatePulse() }
  updatePulse(): void {
    const shouldRun = this.mounted && lumenStatusDotShouldPulse(this.pulse, this.reducedMotion, this.visible)
    if (shouldRun === this.running) return
    clearTimeout(this.startTimer)
    this.running = shouldRun
    this.getUIContext().animateTo({ duration: 0 }, () => { this.ringScale = 1; this.ringOpacity = shouldRun ? 0.7 : 0 })
    if (!shouldRun) return
    this.startTimer = setTimeout(() => {
      if (!this.mounted || !this.running) return
      this.getUIContext().animateTo({ duration: 1600, curve: curves.cubicBezierCurve(0, 0, 0.2, 1), iterations: -1 }, () => {
        this.ringScale = 2.4
        this.ringOpacity = 0
      })
    }, 0)
  }
  build() {
    Stack() {
      Circle().width(8).height(8).fill(lumenStatusDotColor(this.lumenTheme.colors, this.tone, this.currentColor))
        .scale({ x: this.ringScale, y: this.ringScale }).opacity(this.ringOpacity).accessibilityLevel('no')
      Image($rawfile('lumen-status-dot.svg')).width(8).height(8).draggable(false)
        .fillColor(lumenStatusDotColor(this.lumenTheme.colors, this.tone, this.currentColor))
        .accessibilityText(this.label.trim()).accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'no')
    }.width(8).height(8).hitTestBehavior(HitTestMode.None)
      .accessibilityGroup(false).accessibilityLevel(this.label.trim().length > 0 ? 'auto' : 'no-hide-descendants')
      .onVisibleAreaChange([0, 1], (visible: boolean, ratio: number) => { this.visible = visible && ratio > 0; this.updatePulse() })
  }
}
