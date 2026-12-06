import { LumenApprovalResponse, LumenApprovalStatus, lumenApprovalDecisionDisabled } from './AI'
import { LumenAIStatus } from './LumenAIStatus'
import { LumenButton } from './LumenButton'
import { LumenButtonGroup } from './LumenButtonGroup'
import { LumenCard } from './LumenCard'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant } from './Styles'

/** UI decision only: the host must authorize the operation and update its controlled status. */
@Component
export struct LumenApprovalCard {
  @Require @Prop requestId: string = ''
  @Require @Prop label: string = ''
  @Require @Prop statusLabel: string = ''
  @Prop status: LumenApprovalStatus = LumenApprovalStatus.Pending
  @Prop isDisabled: boolean = false
  @Prop approveLabel: string = 'Approve'
  @Prop rejectLabel: string = 'Reject'
  @Require onResponse: (requestId: string, response: LumenApprovalResponse) => void = (_requestId: string, _response: LumenApprovalResponse) => {}
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  private disabled(): boolean { return lumenApprovalDecisionDisabled(this.requestId, this.status, this.isDisabled) }
  private respond(response: LumenApprovalResponse): void {
    if (!this.disabled()) this.onResponse(this.requestId, response)
  }

  build() {
    LumenCard({ fillsWidth: true }) {
      Column({ space: 12 }) {
        LumenText({ text: this.label, variant: LumenTextVariant.Label })
        this.content()
        LumenAIStatus({ text: this.statusLabel })
        LumenButtonGroup() {
          LumenButton({ label: this.approveLabel, isDisabled: this.disabled(), onPress: () => { this.respond(LumenApprovalResponse.Approve) } })
          LumenButton({ label: this.rejectLabel, intent: LumenButtonIntent.Secondary, isDisabled: this.disabled(), onPress: () => { this.respond(LumenApprovalResponse.Reject) } })
        }
      }
      .alignItems(HorizontalAlign.Start).width('100%')
    }
  }
}
