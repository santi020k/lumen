import { common } from '@kit.AbilityKit'
import { uniformTypeDescriptor } from '@kit.ArkData'
import { systemShare } from '@kit.ShareKit'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent, LumenControlSize } from './Styles'
import { LumenShareContent, LumenShareError, LumenShareKind, lumenShareContentValid } from './Overlays'

export type LumenShareContext = common.UIAbilityContext

/** API 11+ system share surface. The host supplies its UIAbility context and application-owned text/link. */
@Component
export struct LumenShareButton {
  @Require context: common.UIAbilityContext
  @Require @Prop label: string = ''
  @Require @Prop content: LumenShareContent = { kind: LumenShareKind.Text, content: '' }
  @Prop intent: LumenButtonIntent = LumenButtonIntent.Secondary
  @Prop controlSize: LumenControlSize = LumenControlSize.Md
  @Prop isDisabled: boolean = false
  @Prop loadingLabel: string = 'Opening share options'
  onError: (reason: LumenShareError) => void = (_reason: LumenShareError) => {}
  onDismiss: () => void = () => {}
  @State presenting: boolean = false
  private mounted: boolean = false
  private generation: number = 0
  private controller: systemShare.ShareController | undefined = undefined
  private dismissHandler: (() => void) | undefined = undefined
  private readonly anchorId: string = `lumen-share-${++lumenShareAnchorSequence}`
  private detach(): void {
    const controller = this.controller
    const handler = this.dismissHandler
    this.controller = undefined
    this.dismissHandler = undefined
    if (canIUse('SystemCapability.Collaboration.SystemShare')) {
      if (controller !== undefined && handler !== undefined) {
        try { controller.off('dismiss', handler) }
        catch { console.warn('[LumenShareButton] System share listener cleanup failed.') }
      }
    }
  }
  private async share(): Promise<void> {
    if (this.isDisabled || this.presenting || !this.mounted || this.label.trim().length === 0) return
    if (!lumenShareContentValid(this.content)) { this.onError(LumenShareError.InvalidContent); return }
    if (canIUse('SystemCapability.Collaboration.SystemShare')) {
      const generation = ++this.generation
      this.presenting = true
      try {
        const data = new systemShare.SharedData({
          utd: this.content.kind === LumenShareKind.Link ? uniformTypeDescriptor.UniformDataType.HYPERLINK : uniformTypeDescriptor.UniformDataType.PLAIN_TEXT,
          content: this.content.content, title: this.content.title ?? ''
        })
        const controller = new systemShare.ShareController(data)
        this.controller = controller
        const handler = (): void => {
          if (generation !== this.generation) return
          this.detach()
          if (this.mounted) { this.presenting = false; this.onDismiss() }
        }
        this.dismissHandler = handler
        controller.on('dismiss', handler)
        await controller.show(this.context, { selectionMode: systemShare.SelectionMode.SINGLE, anchor: this.anchorId,
          previewMode: systemShare.SharePreviewMode.DEFAULT })
      } catch {
        if (generation !== this.generation) return
        this.detach()
        if (this.mounted) { this.presenting = false; this.onError(LumenShareError.PresentationFailed) }
      }
    } else { this.onError(LumenShareError.Unavailable) }
  }
  aboutToAppear(): void { this.mounted = true }
  aboutToDisappear(): void { this.mounted = false; this.generation++; this.detach() }
  build() {
    LumenButton({ label: this.label, intent: this.intent, controlSize: this.controlSize,
      isDisabled: this.isDisabled || this.label.trim().length === 0 || !lumenShareContentValid(this.content),
      loading: this.presenting, loadingLabel: this.loadingLabel, onPress: () => { this.share() } })
      .id(this.anchorId)
  }
}

let lumenShareAnchorSequence: number = 0
