import { LumenBannerVariant, lumenDisplayAnnouncement } from './Display'
import { LumenBanner } from './LumenBanner'
import { lumenAnnounceFeedback } from './NativeFeedback'

/** App-controlled transient feedback; no automatic timeout can dismiss recovery actions. */
@Component
export struct LumenToast {
  @Require @Prop @Watch('queueAnnouncement') title: string = ''
  @Prop @Watch('queueAnnouncement') description: string = ''
  @Prop @Watch('queueAnnouncement') isVisible: boolean = true
  @Prop variant: LumenBannerVariant = LumenBannerVariant.Default
  @Prop dismissLabel: string = 'Dismiss'
  onDismiss?: () => void
  onAnnouncementFailure?: () => void
  private mounted: boolean = false
  private lastAnnouncement: string = ''
  private timer: number = -1
  @Builder emptyContent() {}
  @BuilderParam actions: () => void = this.emptyContent
  @Builder forwardedActions() { this.actions() }

  aboutToAppear(): void { this.mounted = true; this.queueAnnouncement() }
  aboutToDisappear(): void { this.mounted = false; clearTimeout(this.timer) }

  queueAnnouncement(): void {
    clearTimeout(this.timer)
    if (!this.isVisible) { this.lastAnnouncement = ''; return }
    if (!this.mounted) return
    this.timer = setTimeout(() => {
      const message = lumenDisplayAnnouncement([this.title, this.description])
      if (message.length === 0 || message === this.lastAnnouncement) return
      this.lastAnnouncement = message
      const bundleName = this.getUIContext().getHostContext()?.applicationInfo.name ?? ''
      lumenAnnounceFeedback(message, bundleName).then((announced: boolean) => {
        if (!announced && this.mounted) this.onAnnouncementFailure?.()
      })
    }, 0)
  }

  build() {
    Column() {
      if (this.isVisible) {
        LumenBanner({ title: this.title, description: this.description, variant: this.variant,
          dismissLabel: this.dismissLabel, onDismiss: this.onDismiss, actions: this.forwardedActions })
      }
    }
    .width('100%')
  }
}
