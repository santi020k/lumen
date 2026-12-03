import { KeyCode } from '@kit.InputKit'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'

interface LumenPopupState { isVisible: boolean }

/** Focusable native help popup. The named anchor also works without hover or long press. */
@Component
export struct LumenTooltip {
  @Require @Prop label: string = ''
  @Require @Prop text: string = ''
  @Prop open: boolean = false
  @Prop isDisabled: boolean = false
  @Prop closeLabel: string = 'Close help'
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  @State mounted: boolean = false
  private suppressFocusOpen: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private request(open: boolean): void {
    if (!open) this.suppressFocusOpen = true
    if (!open || (!this.isDisabled && this.text.trim().length > 0 && this.label.trim().length > 0)) this.onOpenChange(open)
  }
  @Builder helpContent() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.text)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.ink)
      LumenButton({ label: this.closeLabel, intent: LumenButtonIntent.Quiet, onPress: () => this.request(false) })
        .defaultFocus(true)
    }
    .padding(LumenSpacing.md)
    .constraintSize({ maxWidth: 320 })
    .onKeyEvent((event: KeyEvent) => {
      if (event.type === KeyType.Down && event.keyCode === KeyCode.KEYCODE_ESCAPE) { this.request(false); event.stopPropagation() }
    })
  }
  build() {
    LumenButton({ label: this.label, intent: LumenButtonIntent.Quiet,
      isDisabled: this.isDisabled || this.text.trim().length === 0 || this.label.trim().length === 0,
      onPress: () => this.request(!this.open) })
      .accessibilityDescription(this.text)
      .onHover((hover: boolean) => { if (hover) this.request(true) })
      .onFocus(() => { if (!this.suppressFocusOpen) this.request(true) })
      .onBlur(() => { this.suppressFocusOpen = false })
      .bindPopup(this.mounted && this.open && !this.isDisabled && this.text.trim().length > 0, {
        builder: this.helpContent, popupColor: this.lumenTheme.colors.surface, focusable: true, autoCancel: true,
        onStateChange: (event: LumenPopupState) => { if (!event.isVisible && this.open && this.mounted) this.request(false) }
      })
      .onAppear(() => { this.mounted = true })
      .onDisAppear(() => { this.mounted = false })
  }
}
