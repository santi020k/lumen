import { lumenNativeLabel } from './NativeLabel'
import { window } from '@kit.ArkUI'
import { i18n } from '@kit.LocalizationKit'
import { KeyCode } from '@kit.InputKit'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'
import { LumenPopoverPlacement, lumenPopoverAtLeft, lumenPopoverAtTop, lumenPopoverBounds } from './Popover'

interface LumenPopoverState { isVisible: boolean }

/** Native non-modal anchored panel with platform collision handling and focus restoration. */
@Component
export struct LumenPopover {
  @Require @Prop label: string = ''
  @Prop open: boolean = false
  @Prop isDisabled: boolean = false
  @Prop placement: LumenPopoverPlacement = LumenPopoverPlacement.BottomStart
  @Prop rtl: boolean | undefined = undefined
  @Prop closeLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_close'), 'Close')
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  onPresentationError: () => void = () => {}
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @State ready: boolean = false
  @State windowWidth: number = 320
  @State windowHeight: number = 480
  @State anchorY: number = 0
  @State anchorHeight: number = 44
  private mounted: boolean = false
  private generation: number = 0
  private hostWindow: window.Window | undefined = undefined
  private readonly sizeChanged: (size: window.Size) => void = (size: window.Size): void => {
    if (this.mounted) { this.windowWidth = this.getUIContext().px2vp(size.width); this.windowHeight = this.getUIContext().px2vp(size.height) }
  }
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private nativePlacement(): Placement {
    const rtl = this.rtl ?? i18n.isRTL(i18n.System.getSystemLanguage())
    if (lumenPopoverAtTop(this.placement)) return lumenPopoverAtLeft(this.placement, rtl) ? Placement.TopLeft : Placement.TopRight
    return lumenPopoverAtLeft(this.placement, rtl) ? Placement.BottomLeft : Placement.BottomRight
  }
  private async attach(): Promise<void> {
    const generation = ++this.generation
    const context = this.getUIContext().getHostContext()
    if (context === undefined) { this.onPresentationError(); return }
    try {
      const hostWindow = await window.getLastWindow(context)
      if (!this.mounted || generation !== this.generation) return
      const rect = hostWindow.getWindowProperties().windowRect
      this.windowWidth = this.getUIContext().px2vp(rect.width); this.windowHeight = this.getUIContext().px2vp(rect.height)
      hostWindow.on('windowSizeChange', this.sizeChanged)
      this.hostWindow = hostWindow
      this.ready = true
    } catch { if (this.mounted && generation === this.generation) this.onPresentationError() }
  }
  aboutToDisappear(): void {
    this.mounted = false; this.generation++; this.ready = false
    const hostWindow = this.hostWindow
    this.hostWindow = undefined
    if (hostWindow !== undefined) {
      try { hostWindow.off('windowSizeChange', this.sizeChanged) }
      catch { console.warn('[LumenPopover] Window listener cleanup failed.') }
    }
  }
  @Builder popoverContent() {
    Scroll() {
      Column({ space: LumenSpacing.md }) {
        this.content()
        LumenButton({ label: this.closeLabel, intent: LumenButtonIntent.Quiet, onPress: () => this.onOpenChange(false) }).defaultFocus(true)
      }.width('100%').alignItems(HorizontalAlign.Start).padding(LumenSpacing.lg)
    }
    .width(lumenPopoverBounds(this.windowWidth, this.windowHeight, this.anchorY, this.anchorHeight).width)
    .constraintSize({ maxHeight: lumenPopoverBounds(this.windowWidth, this.windowHeight, this.anchorY, this.anchorHeight).maxHeight })
    .backgroundColor(this.lumenTheme.colors.surface).borderRadius(LumenRadius.md)
    .border({ width: 1, color: this.lumenTheme.colors.line }).clip(true)
    .onKeyEvent((event: KeyEvent) => {
      if (event.type === KeyType.Down && event.keyCode === KeyCode.KEYCODE_ESCAPE) { this.onOpenChange(false); event.stopPropagation() }
    })
  }
  build() {
    LumenButton({ label: this.label, intent: LumenButtonIntent.Secondary, isDisabled: this.isDisabled || this.label.trim().length === 0,
      onPress: () => { if (!this.isDisabled && this.label.trim().length > 0) this.onOpenChange(!this.open) } })
      .accessibilityDescription(this.open ? this.expandedLabel : this.collapsedLabel)
      .bindPopup(this.ready && this.open && !this.isDisabled && this.label.trim().length > 0, {
        builder: this.popoverContent, placement: this.nativePlacement(), targetSpace: 6, enableArrow: false,
        popupColor: this.lumenTheme.colors.surface, backgroundBlurStyle: BlurStyle.NONE,
        mask: false, focusable: true, autoCancel: true, radius: LumenRadius.md,
        shadow: ShadowStyle.OUTER_DEFAULT_SM,
        onStateChange: (event: LumenPopoverState) => { if (!event.isVisible && this.open && this.mounted) this.onOpenChange(false) }
      })
      .onAreaChange((_old: Area, area: Area) => {
        const y = Number(area.globalPosition.y); const height = Number(area.height)
        if (Number.isFinite(y)) this.anchorY = y
        if (Number.isFinite(height) && height >= 0) this.anchorHeight = height
      })
      .onAppear(() => { if (!this.mounted) { this.mounted = true; this.attach() } })
  }
}
