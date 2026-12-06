import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'

class LumenAlertDialogState {
  title: string = ''
  description: string = ''
  confirmLabel: string = 'Confirm'
  cancelLabel: string = 'Cancel'
  loadingLabel: string = 'Loading'
  loading: boolean = false
  isDisabled: boolean = false
  destructive: boolean = false
}

@CustomDialog
struct LumenAlertDialogContent {
  controller: CustomDialogController
  @Link state: LumenAlertDialogState
  onConfirm: () => void = () => {}
  onCancel: () => void = () => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  build() {
    Column({ space: LumenSpacing.md }) {
      Text(this.state.title)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.lgSize)
        .fontWeight(LumenTypography.semiboldWeight)
        .fontColor(this.lumenTheme.colors.ink)
      if (this.state.description.length > 0) {
        Text(this.state.description)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontColor(this.lumenTheme.colors.inkSoft)
      }
      Flex({ wrap: FlexWrap.Wrap, justifyContent: FlexAlign.End }) {
        LumenButton({ label: this.state.cancelLabel, intent: LumenButtonIntent.Quiet, onPress: this.onCancel })
          .defaultFocus(true).margin(LumenSpacing.xs)
        LumenButton({ label: this.state.confirmLabel, intent: this.state.destructive ? LumenButtonIntent.Danger : LumenButtonIntent.Primary,
          loading: this.state.loading, loadingLabel: this.state.loadingLabel, isDisabled: this.state.isDisabled,
          onPress: () => { if (!this.state.loading && !this.state.isDisabled) this.onConfirm() } })
          .margin(LumenSpacing.xs)
      }.width('100%')
    }
    .padding(LumenSpacing.lg)
    .width('100%')
    .constraintSize({ maxWidth: 480 })
    .alignItems(HorizontalAlign.Start)
    .backgroundColor(this.lumenTheme.colors.surface)
    .borderRadius(LumenRadius.lg)
  }
}

/** Native modal focus containment. Confirm is host-owned; cancel and Back request controlled closure. */
@Component
export struct LumenAlertDialog {
  @Require @Prop @Watch('sync') title: string = ''
  @Prop @Watch('sync') description: string = ''
  @Prop @Watch('sync') open: boolean = false
  @Prop @Watch('sync') confirmLabel: string = 'Confirm'
  @Prop @Watch('sync') cancelLabel: string = 'Cancel'
  @Prop @Watch('sync') loadingLabel: string = 'Loading'
  @Prop @Watch('sync') loading: boolean = false
  @Prop @Watch('sync') isDisabled: boolean = false
  @Prop @Watch('sync') destructive: boolean = false
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  onConfirm: () => void = () => {}
  @State state: LumenAlertDialogState = new LumenAlertDialogState()
  private mounted: boolean = false
  private shown: boolean = false
  private controller: CustomDialogController = new CustomDialogController({
    builder: LumenAlertDialogContent({ state: $state,
      onConfirm: () => { if (this.open && !this.loading && !this.isDisabled) this.onConfirm() },
      onCancel: () => this.onOpenChange(false) }),
    autoCancel: false, customStyle: true, isModal: true, alignment: DialogAlignment.Center,
    onWillDismiss: (_action: DismissDialogAction) => this.onOpenChange(false)
  })

  private sync(): void {
    const state = new LumenAlertDialogState()
    state.title = this.title; state.description = this.description
    state.confirmLabel = this.confirmLabel; state.cancelLabel = this.cancelLabel; state.loadingLabel = this.loadingLabel
    state.loading = this.loading; state.isDisabled = this.isDisabled; state.destructive = this.destructive
    this.state = state
    const show = this.mounted && this.open && this.title.trim().length > 0
    if (show && !this.shown) { this.shown = true; this.controller.open() }
    else if (!show && this.shown) { this.shown = false; this.controller.close() }
  }
  aboutToDisappear(): void { this.mounted = false; this.shown = false; this.controller.close() }
  build() {
    Blank().width(0).height(0).onAppear(() => { this.mounted = true; this.sync() })
  }
}
