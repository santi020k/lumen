import { LumenMessageCopyDetail, LumenMessageCopyState, LumenMessageFeedback, lumenCopyLabel, lumenMessageCanCopy, lumenMessageActionsDisabled, nextLumenMessageFeedback } from './AI'
import { LumenAIStatus } from './LumenAIStatus'
import { LumenButton } from './LumenButton'
import { LumenButtonGroup } from './LumenButtonGroup'
import { LumenChip } from './LumenChip'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextTone, LumenTextVariant } from './Styles'

/** Copy and retry request host operations; feedback is controlled and never persisted here. */
@Component
export struct LumenMessageActions {
  @Require @Prop @Watch('resetCopy') messageId: string = ''
  @Prop @Watch('resetCopy') copyValue: string = ''
  @Prop label: string = 'Message actions'
  @Prop copyLabel: string = 'Copy'
  @Prop copyingLabel: string = 'Copying'
  @Prop copiedLabel: string = 'Copied'
  @Prop copyErrorLabel: string = 'Could not copy'
  @Prop retryLabel: string = 'Retry'
  @Prop positiveLabel: string = 'Good response'
  @Prop negativeLabel: string = 'Bad response'
  @Prop feedback: LumenMessageFeedback = LumenMessageFeedback.None
  @Prop @Watch('resetCopy') isDisabled: boolean = false
  @Prop showFeedback: boolean = true
  onCopy?: (detail: LumenMessageCopyDetail) => boolean | Promise<boolean>
  onRetry?: (messageId: string) => void
  onFeedback?: (messageId: string, feedback: LumenMessageFeedback) => void
  @State private copyState: LumenMessageCopyState = LumenMessageCopyState.Idle
  private mounted: boolean = false
  private copyVersion: number = 0
  private timer: number = -1

  aboutToAppear(): void { this.mounted = true }
  aboutToDisappear(): void { this.mounted = false; this.resetCopy() }
  resetCopy(): void { this.copyVersion += 1; clearTimeout(this.timer); this.copyState = LumenMessageCopyState.Idle }
  private inactive(): boolean { return lumenMessageActionsDisabled(this.messageId, this.isDisabled) }
  private copyName(): string {
    return lumenCopyLabel(this.copyState, this.copyLabel, this.copiedLabel, this.copyErrorLabel, this.copyingLabel)
  }
  private async requestCopy(): Promise<void> {
    const copy = this.onCopy
    if (!this.mounted || copy === undefined || !lumenMessageCanCopy(this.messageId, this.isDisabled, this.copyState)) return
    const version = ++this.copyVersion
    clearTimeout(this.timer)
    this.copyState = LumenMessageCopyState.Pending
    let success = false
    try { success = await copy({ messageId: this.messageId, value: this.copyValue }) } catch { success = false }
    if (!this.mounted || version !== this.copyVersion) return
    this.copyState = success ? LumenMessageCopyState.Copied : LumenMessageCopyState.Error
    this.timer = setTimeout(() => { if (version === this.copyVersion) this.copyState = LumenMessageCopyState.Idle }, 2000)
  }
  private rate(pressed: LumenMessageFeedback): void {
    if (!this.inactive()) this.onFeedback?.(this.messageId, nextLumenMessageFeedback(this.feedback, pressed))
  }

  build() {
    Column({ space: 8 }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
      LumenButtonGroup() {
        if (this.onCopy !== undefined) {
          LumenButton({ label: this.copyName(), intent: LumenButtonIntent.Quiet,
            isDisabled: !lumenMessageCanCopy(this.messageId, this.isDisabled, this.copyState),
            onPress: () => { this.requestCopy() } })
        }
        if (this.onRetry !== undefined) {
          LumenButton({ label: this.retryLabel, intent: LumenButtonIntent.Quiet, isDisabled: this.inactive(),
            onPress: () => { if (!this.inactive()) this.onRetry?.(this.messageId) } })
        }
        if (this.showFeedback && this.onFeedback !== undefined) {
          LumenChip({ label: this.positiveLabel, selected: this.feedback === LumenMessageFeedback.Positive,
            isDisabled: this.inactive(), onPress: () => { this.rate(LumenMessageFeedback.Positive) } })
          LumenChip({ label: this.negativeLabel, selected: this.feedback === LumenMessageFeedback.Negative,
            isDisabled: this.inactive(), onPress: () => { this.rate(LumenMessageFeedback.Negative) } })
        }
      }
      LumenAIStatus({ text: this.copyState === LumenMessageCopyState.Idle ? '' : this.copyName(),
        tone: this.copyState === LumenMessageCopyState.Error ? LumenTextTone.Danger : LumenTextTone.Muted })
    }
    .alignItems(HorizontalAlign.Start)
  }
}
