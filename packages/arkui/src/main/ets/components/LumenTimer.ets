// cspell:words tnum
import { ApplicationStateChangeCallback, common } from '@kit.AbilityKit'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenTypography } from '../tokens/Tokens.generated'
import { lumenAnnounceFeedback } from './NativeFeedback'
import { LumenTimerMode, LumenTimerFormat, LumenTimerAnnounce, LumenTimerUnit, LumenTimerConfig, LumenTimerSnapshot,
  LumenTimerFormatter, LumenTimerSession, LumenTimerError, resolveLumenTimerConfig, createLumenTimerFormatter,
  getLumenTimerSnapshot, getLumenTimerTickDelay, splitLumenTimerDuration } from './Timer'

/** Absolute epoch-millisecond timer. Entering the background stops scheduled work, never elapsed time. */
@Component
export struct LumenTimer {
  @Require @Prop label: string = ''
  @Prop @Watch('configure') mode: LumenTimerMode = 'countdown'
  @Prop @Watch('configure') to: number | undefined = undefined
  @Prop @Watch('configure') from: number | undefined = undefined
  @Prop @Watch('configure') format: LumenTimerFormat = 'clock'
  @Prop @Watch('configure') units: LumenTimerUnit[] = []
  @Prop @Watch('configure') locale: string = ''
  @Prop @Watch('configure') announce: LumenTimerAnnounce = 'off'
  @Prop @Watch('configure') completeLabel: string = 'Timer complete'
  onComplete: () => void = () => {}
  onError: (reason: LumenTimerError) => void = (_reason: LumenTimerError) => {}
  @State snapshot: LumenTimerSnapshot = getLumenTimerSnapshot(resolveLumenTimerConfig({}), Date.now())
  private config: LumenTimerConfig = resolveLumenTimerConfig({})
  private formatter: LumenTimerFormatter = createLumenTimerFormatter()
  private session: LumenTimerSession = new LumenTimerSession()
  private timeoutId: number | undefined = undefined
  private mounted: boolean = false
  private active: boolean = false
  private context: common.ApplicationContext | undefined = undefined
  private readonly lifecycle: ApplicationStateChangeCallback = {
    onApplicationForeground: (): void => { if (this.mounted) { this.active = true; this.tick() } },
    onApplicationBackground: (): void => { this.active = false; this.clearTick() }
  }
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private clearTick(): void {
    if (this.timeoutId !== undefined) clearTimeout(this.timeoutId)
    this.timeoutId = undefined
  }
  private configure(): void {
    this.config = resolveLumenTimerConfig({ mode: this.mode, to: this.to, from: this.from, format: this.format,
      units: this.units, locale: this.locale, announce: this.announce, completeLabel: this.completeLabel })
    this.formatter = createLumenTimerFormatter(this.config.locale)
    this.clearTick()
    // The fresh rendered snapshot seeds new targets even when ticking is suspended in the background.
    this.snapshot = getLumenTimerSnapshot(this.config, Date.now(), this.formatter)
    this.session.seed(this.config, this.snapshot)
    if (this.mounted && this.active) this.tick()
  }
  private tick(): void {
    this.clearTick()
    if (!this.mounted || !this.active) return
    const update = this.session.update(this.config, Date.now(), this.formatter)
    this.snapshot = update.snapshot
    if (update.announcement !== undefined && this.context !== undefined) {
      lumenAnnounceFeedback(update.announcement, this.context.applicationInfo.name).then((sent: boolean) => {
        if (!sent && this.mounted) this.onError(LumenTimerError.AnnouncementFailed)
      })
    }
    if (update.completed) this.onComplete()
    if (this.mounted && this.active && this.snapshot.state === 'running' && this.config.instant !== undefined) {
      this.timeoutId = setTimeout(() => this.tick(), getLumenTimerTickDelay(this.config.instant, Date.now()))
    }
  }
  aboutToAppear(): void {
    this.mounted = true
    this.session = new LumenTimerSession()
    this.configure()
    try {
      const context = this.getUIContext().getHostContext()?.getApplicationContext()
      if (context === undefined) { this.onError(LumenTimerError.LifecycleUnavailable); return }
      context.on('applicationStateChange', this.lifecycle)
      this.context = context
      this.active = true
      this.tick()
    } catch { this.onError(LumenTimerError.LifecycleUnavailable) }
  }
  aboutToDisappear(): void {
    this.mounted = false; this.active = false; this.clearTick()
    const context = this.context
    this.context = undefined
    if (context !== undefined) {
      try { context.off('applicationStateChange', this.lifecycle) }
      catch { console.warn('[LumenTimer] Application listener cleanup failed.') }
    }
  }
  private spoken(): string {
    return this.snapshot.state === 'invalid' ? this.snapshot.text : this.formatter.spoken(splitLumenTimerDuration(this.snapshot.seconds, this.config.units), this.config.units)
  }
  build() {
    Text(this.snapshot.text)
      .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.mdSize).fontFeature('"tnum" 1')
      .fontColor(this.snapshot.state === 'running' ? this.lumenTheme.colors.ink : this.lumenTheme.colors.inkMuted)
      .maxLines(1)
      .accessibilityText(this.label)
      .accessibilityDescription(this.spoken())
  }
}
