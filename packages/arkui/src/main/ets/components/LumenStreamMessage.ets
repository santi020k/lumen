import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenStreamStatus, lumenStreamTone } from './AI'
import { LumenAIStatus } from './LumenAIStatus'
import { LumenSpinner } from './LumenSpinner'
import { LumenText } from './LumenText'
import { LumenTextTone, LumenTextVariant } from './Styles'

/** Only the status label announces changes; streamed prose remains ordinary readable content. */
@Component
export struct LumenStreamMessage {
  @Require @Prop statusLabel: string = ''
  @Prop status: LumenStreamStatus = LumenStreamStatus.Idle
  @Prop label: string = 'Assistant'
  @Prop text: string = ''
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @BuilderParam actions: () => void = this.emptyContent
  @BuilderParam sources: () => void = this.emptyContent

  build() {
    Column({ space: LumenSpacing.md }) {
      if (this.label.length > 0) {
        LumenText({ text: this.label, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
      }
      if (this.text.length > 0) { LumenText({ text: this.text }) }
      this.content()
      Row({ space: LumenSpacing.sm }) {
        if (this.status === LumenStreamStatus.Streaming) { LumenSpinner({ decorative: true, indicatorSize: 16 }) }
        LumenAIStatus({ text: this.statusLabel, tone: lumenStreamTone(this.status) })
      }
      this.actions()
      this.sources()
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
