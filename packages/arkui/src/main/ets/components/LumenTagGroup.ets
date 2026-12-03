import { accessibility } from '@kit.AccessibilityKit'
import { LengthMetrics } from '@kit.ArkUI'
import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenTagItem, lumenTagItems, lumenTagRemovable, lumenTagRemovalFocus } from './EverydayDisplay'
import { LumenIcon } from './LumenIcon'
import { createLumenRadioGroupFallback } from './Selection'
import { lumenColorWithAlpha, lumenDisabledOpacity } from './Styles'

/** Host removes tags; only a confirmed removal moves keyboard and accessibility focus. */
@Component
export struct LumenTagGroup {
  @Require @Prop label: string = ''
  @Prop @Watch('tagsChanged') tags: LumenTagItem[] = []
  @Prop isDisabled: boolean = false
  onRemove?: (value: string) => void
  removeLabel: (label: string) => string = (label: string) => `Remove ${label}`
  onFocusRestoreFailure?: () => void
  private readonly groupId: string = `lumen-tags-${createLumenRadioGroupFallback()}`
  private pendingValue: string = ''
  private pendingOrder: string[] = []
  private focusTimer: number = -1
  private mounted: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  aboutToAppear(): void { this.mounted = true }
  aboutToDisappear(): void {
    this.mounted = false; clearTimeout(this.focusTimer)
    this.pendingValue = ''; this.pendingOrder = []
  }
  private removeId(value: string): string { return `${this.groupId}-${value}` }
  private canRemove(tag: LumenTagItem): boolean { return !this.isDisabled && tag.disabled !== true && lumenTagRemovable(tag, this.onRemove !== undefined) }
  private remove(tag: LumenTagItem): void {
    const items = lumenTagItems(this.tags)
    const current = items.find(item => item.value === tag.value)
    if (current === undefined || !this.canRemove(current)) return
    clearTimeout(this.focusTimer)
    this.pendingValue = tag.value
    this.pendingOrder = items.filter(item => this.canRemove(item)).map(item => item.value)
    this.onRemove?.(tag.value)
  }
  tagsChanged(): void {
    if (!this.mounted || this.pendingValue.length === 0 || this.tags.some(tag => tag.value === this.pendingValue)) return
    const removedValue = this.pendingValue
    const previous = this.pendingOrder
    this.pendingValue = ''
    this.pendingOrder = []
    clearTimeout(this.focusTimer)
    this.focusTimer = setTimeout(() => {
      if (!this.mounted) return
      const next = lumenTagRemovalFocus(this.tags, previous, removedValue)
      if (next === undefined) return
      const useGroup = this.isDisabled || this.onRemove === undefined || next.length === 0
      this.restoreFocus(useGroup ? this.groupId : this.removeId(next))
    }, 0)
  }
  private async restoreFocus(id: string): Promise<void> {
    if (!this.mounted) return
    try {
      this.getUIContext().getFocusController().requestFocus(id)
      const bundleName = this.getUIContext().getHostContext()?.applicationInfo.name ?? ''
      const event = new accessibility.EventInfo('requestFocusForAccessibility', bundleName, 'common')
      event.customId = id
      await accessibility.sendAccessibilityEvent(event)
    } catch { if (this.mounted) this.onFocusRestoreFailure?.() }
  }
  build() {
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(LumenSpacing.sm), cross: LengthMetrics.vp(LumenSpacing.sm) } }) {
      ForEach(lumenTagItems(this.tags), (tag: LumenTagItem) => {
        Row({ space: 6 }) {
          Text(tag.label).fontFamily(this.lumenTheme.fontFamily).fontSize(13).fontWeight(LumenTypography.semiboldWeight).fontColor(this.lumenTheme.colors.ink)
          if (lumenTagRemovable(tag, this.onRemove !== undefined)) {
            Button({ type: ButtonType.Circle }) { LumenIcon({ name: LumenIconName.X, iconSize: 12, tint: this.lumenTheme.colors.inkSoft }) }
              .id(this.removeId(tag.value)).width(18).height(18).padding(0)
              .responseRegion({ x: -13, y: -13, width: 44, height: 44 })
              .backgroundColor(lumenColorWithAlpha(this.lumenTheme.colors.ink, 0.1))
              .accessibilityText(this.removeLabel(tag.label)).enabled(this.canRemove(tag))
              .onClick(() => { this.remove(tag) })
          }
        }.constraintSize({ minHeight: 28 }).padding({ left: 9, right: 9, top: LumenSpacing.xs, bottom: LumenSpacing.xs })
          .backgroundColor(this.lumenTheme.colors.brandSoft).border({ width: 1, color: this.lumenTheme.colors.line }).borderRadius(LumenRadius.sm)
          .opacity(this.isDisabled || tag.disabled === true ? lumenDisabledOpacity : 1).accessibilityGroup(false)
      }, (tag: LumenTagItem) => tag.value)
    }.id(this.groupId).constraintSize({ minHeight: 28 }).focusable(true)
      .accessibilityGroup(false).accessibilityText(this.label).accessibilityLevel('yes')
  }
}
