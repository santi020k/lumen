import { lumenNativeLabel } from './NativeLabel'
import { LumenStreamStatus, resolveLumenReasoningOpen } from './AI'
import { LumenDisclosure } from './LumenDisclosure'
import { LumenText } from './LumenText'

/** Follows stream lifecycle until the user chooses an expanded state. */
@Component
export struct LumenReasoning {
  @Require @Prop label: string = ''
  @Prop @Watch('statusChanged') status: LumenStreamStatus = LumenStreamStatus.Complete
  @Prop open: boolean | undefined = undefined
  @Prop defaultOpen: boolean | undefined = undefined
  @Prop collapseOnComplete: boolean = true
  @Prop isDisabled: boolean = false
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  @Prop text: string = ''
  onOpenChange?: (open: boolean) => void
  @State private draftOpen: boolean = false
  private previousStatus: LumenStreamStatus = LumenStreamStatus.Complete
  private userToggled: boolean = false
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  aboutToAppear(): void {
    this.previousStatus = this.status
    this.draftOpen = this.defaultOpen ?? this.status === LumenStreamStatus.Streaming
  }
  private resolvedOpen(): boolean { return this.open ?? this.draftOpen }
  private requestOpen(next: boolean): void {
    if (this.open === undefined) this.draftOpen = next
    this.onOpenChange?.(next)
  }
  statusChanged(): void {
    const next = resolveLumenReasoningOpen(this.resolvedOpen(), this.previousStatus, this.status, this.userToggled, this.collapseOnComplete)
    this.previousStatus = this.status
    if (next !== this.resolvedOpen()) this.requestOpen(next)
  }

  build() {
    LumenDisclosure({ title: this.label, expanded: this.resolvedOpen(), expandedLabel: this.expandedLabel,
      collapsedLabel: this.collapsedLabel, isDisabled: this.isDisabled || (this.open !== undefined && this.onOpenChange === undefined),
      onExpandedChange: (open: boolean) => { this.userToggled = true; this.requestOpen(open) } }) {
      if (this.text.length > 0) { LumenText({ text: this.text }) }
      this.content()
    }
  }
}
