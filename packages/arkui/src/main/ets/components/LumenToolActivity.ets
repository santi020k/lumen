import { lumenNativeLabel } from './NativeLabel'
import { LumenToolStatus, lumenToolTone } from './AI'
import { LumenAIStatus } from './LumenAIStatus'
import { LumenDisclosure } from './LumenDisclosure'

/** Tool progress and results belong to the host; this component never executes a tool. */
@Component
export struct LumenToolActivity {
  @Require @Prop label: string = ''
  @Require @Prop statusLabel: string = ''
  @Prop status: LumenToolStatus = LumenToolStatus.Queued
  @Prop open: boolean | undefined = undefined
  @Prop defaultOpen: boolean = false
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  @State private draftOpen: boolean = false
  onOpenChange?: (open: boolean) => void
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  aboutToAppear(): void { this.draftOpen = this.defaultOpen }

  build() {
    Column({ space: 8 }) {
      LumenDisclosure({ title: this.label, expanded: this.open ?? this.draftOpen,
        expandedLabel: this.expandedLabel, collapsedLabel: this.collapsedLabel,
        isDisabled: this.open !== undefined && this.onOpenChange === undefined,
        onExpandedChange: (next: boolean) => {
          if (this.open === undefined) this.draftOpen = next
          this.onOpenChange?.(next)
        } }) { this.content() }
      LumenAIStatus({ text: this.statusLabel, tone: lumenToolTone(this.status) })
    }
    .alignItems(HorizontalAlign.Start)
    .width('100%')
  }
}
