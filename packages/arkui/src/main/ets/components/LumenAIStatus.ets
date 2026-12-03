import { lumenAiShouldAnnounce } from './AI'
import { LumenText } from './LumenText'
import { lumenAnnounceFeedback } from './NativeFeedback'
import { LumenTextTone, LumenTextVariant } from './Styles'

/** Internal status-only announcement boundary. It never receives streamed message content. */
@Component
export struct LumenAIStatus {
  @Prop @Watch('onStatusChange') text: string = ''
  @Prop tone: LumenTextTone = LumenTextTone.Muted
  onAnnouncementFailure?: () => void
  private mounted: boolean = false
  private previous: string = ''
  private timer: number = -1

  aboutToAppear(): void { this.mounted = true; this.previous = this.text }
  aboutToDisappear(): void { this.mounted = false; clearTimeout(this.timer) }

  onStatusChange(): void {
    if (!this.mounted) return
    clearTimeout(this.timer)
    this.timer = setTimeout(() => {
      const next = this.text
      const changed = lumenAiShouldAnnounce(this.previous, next)
      this.previous = next
      if (!changed) return
      const bundleName = this.getUIContext().getHostContext()?.applicationInfo.name ?? ''
      lumenAnnounceFeedback(next, bundleName).then((announced: boolean) => {
        if (!announced && this.mounted) this.onAnnouncementFailure?.()
      })
    }, 0)
  }

  build() {
    Column() {
      if (this.text.length > 0) {
        LumenText({ text: this.text, variant: LumenTextVariant.Caption, tone: this.tone })
      }
    }
  }
}
