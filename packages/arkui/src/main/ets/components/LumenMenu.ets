import { lumenNativeLabel } from './NativeLabel'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenTypography } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'
import { LumenMenuItem, lumenMenuItemsValid, lumenMenuCanActivate } from './Overlays'

/** Native anchored menu: platform keyboard navigation, dismissal and focus restoration. */
@Component
export struct LumenMenu {
  @Require @Prop label: string = ''
  @Prop items: LumenMenuItem[] = []
  @Prop open: boolean = false
  @Prop isDisabled: boolean = false
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  onAction: (id: string) => void = (_id: string) => {}
  @State mounted: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder menuContent() {
    Menu() {
      ForEach(this.items, (item: LumenMenuItem) => {
        MenuItem({ content: item.label })
          .contentFont({ family: this.lumenTheme.fontFamily, size: LumenTypography.smSize })
          .contentFontColor(item.destructive === true ? this.lumenTheme.colors.danger : this.lumenTheme.colors.ink)
          .enabled(!this.isDisabled && item.disabled !== true)
          .constraintSize({ minHeight: 44 })
          .onClick(() => {
            if (this.open && lumenMenuCanActivate(this.items, item.id, this.isDisabled)) {
              this.onAction(item.id)
              this.onOpenChange(false)
            }
          })
      }, (item: LumenMenuItem) => item.id)
    }
  }

  build() {
    LumenButton({ label: this.label, intent: LumenButtonIntent.Secondary,
      isDisabled: this.isDisabled || !lumenMenuItemsValid(this.items) || this.items.length === 0 || this.label.trim().length === 0,
      onPress: () => {
        if (!this.isDisabled && lumenMenuItemsValid(this.items) && this.items.length > 0 && this.label.trim().length > 0) this.onOpenChange(!this.open)
      } })
      .accessibilityDescription(this.open ? this.expandedLabel : this.collapsedLabel)
      .bindMenu(this.mounted && this.open && !this.isDisabled && lumenMenuItemsValid(this.items) && this.items.length > 0,
        this.menuContent, { onDisappear: () => { if (this.open && this.mounted) this.onOpenChange(false) } })
      .onAppear(() => { this.mounted = true })
      .onDisAppear(() => { this.mounted = false })
  }
}
