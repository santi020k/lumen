import { KeyCode } from '@kit.InputKit'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenSearchField } from './LumenSearchField'
import { LumenSheet } from './LumenSheet'
import { LumenButtonIntent } from './Styles'
import { LumenCommandGroup, LumenCommandItem, LumenCommandDirection, lumenCommandGroupsValid, lumenCommandFilter, lumenCommandActive, lumenCommandMove } from './Overlays'

export class LumenCommandLabels {
  search: string = 'Search commands'
  clear: string = 'Clear search'
  close: string = 'Close commands'
  previous: string = 'Previous command'
  next: string = 'Next command'
  select: string = 'Run highlighted command'
  empty: string = 'No matching commands'
  invalid: string = 'Invalid commands'
  loading: string = 'Loading'
  noActive: string = 'No command highlighted'
  active: string = 'Highlighted'
}

/** Controlled command palette with literal grouped filtering, native search and guarded execution. */
@Component
export struct LumenCommand {
  @Require @Prop label: string = ''
  @Prop groups: LumenCommandGroup[] = []
  @Prop open: boolean = false
  @Prop query: string = ''
  @Prop activeId: string = ''
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop error: string = ''
  @Prop autoFocus: boolean = true
  @Prop labels: LumenCommandLabels = new LumenCommandLabels()
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  onQueryChange: (query: string) => void = (_query: string) => {}
  onActiveChange: (id: string) => void = (_id: string) => {}
  onAction: (id: string) => void = (_id: string) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private locked(): boolean {
    return !this.open || this.isDisabled || this.readOnly || this.loading || this.error.length > 0 || !lumenCommandGroupsValid(this.groups)
  }
  private move(direction: LumenCommandDirection): void {
    if (this.locked()) return
    const next = lumenCommandMove(this.groups, this.query, this.activeId, direction)
    if (next !== undefined) this.onActiveChange(next)
  }
  private activate(id: string): void {
    if (!this.locked() && lumenCommandActive(this.groups, this.query, id) !== undefined) {
      this.onActiveChange(id)
      this.onAction(id)
    }
  }
  private handleKey(event: KeyEvent): void {
    if (event.type !== KeyType.Down) return
    if (event.keyCode === KeyCode.KEYCODE_ESCAPE) this.onOpenChange(false)
    else if (event.keyCode === KeyCode.KEYCODE_DPAD_DOWN) this.move(LumenCommandDirection.Next)
    else if (event.keyCode === KeyCode.KEYCODE_DPAD_UP) this.move(LumenCommandDirection.Previous)
    else return
    event.stopPropagation()
  }
  @Builder commandContent() {
    Column({ space: LumenSpacing.sm }) {
      LumenSearchField({ label: this.labels.search, clearLabel: this.labels.clear, value: this.query,
        isDisabled: this.isDisabled || this.loading || this.error.length > 0, readOnly: this.readOnly, focusOnAppear: this.autoFocus,
        onValueChange: (value: string) => { if (!this.locked()) this.onQueryChange(value) },
        onSubmit: (_value: string) => this.activate(this.activeId) })
      if (this.error.length > 0 || this.loading || !lumenCommandGroupsValid(this.groups)) {
        Text(this.error.length > 0 ? this.error : this.loading ? this.labels.loading : this.labels.invalid)
          .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkSoft)
      } else {
        Scroll() {
          Column({ space: LumenSpacing.sm }) {
            if (lumenCommandFilter(this.groups, this.query).length === 0) {
              Text(this.labels.empty)
                .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkSoft)
            }
            ForEach(lumenCommandFilter(this.groups, this.query), (group: LumenCommandGroup) => {
              Text(group.label.length > 0 ? group.label : group.id)
                .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
                .fontWeight(LumenTypography.semiboldWeight).fontColor(this.lumenTheme.colors.inkMuted)
              ForEach(group.items, (item: LumenCommandItem) => {
                Button({ type: ButtonType.Normal }) {
                  Row({ space: LumenSpacing.sm }) {
                    Column({ space: LumenSpacing.xs }) {
                      Text(item.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink)
                      if ((item.detail ?? '').length > 0) {
                        Text(item.detail ?? '').fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkSoft)
                      }
                    }.alignItems(HorizontalAlign.Start).layoutWeight(1)
                    if ((item.shortcut ?? '').length > 0) {
                      Text(item.shortcut ?? '').fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkMuted)
                    }
                  }.padding(LumenSpacing.sm).width('100%')
                }
                .width('100%').constraintSize({ minHeight: 44 }).borderRadius(LumenRadius.sm)
                .backgroundColor(item.id === this.activeId ? this.lumenTheme.colors.brandSoft : this.lumenTheme.colors.surface)
                .enabled(!this.locked() && item.disabled !== true)
                .accessibilityDescription(item.id === this.activeId ? this.labels.active : '')
                .onFocus(() => { if (!this.locked() && item.disabled !== true) this.onActiveChange(item.id) })
                .onClick(() => this.activate(item.id))
              }, (item: LumenCommandItem) => item.id)
            }, (group: LumenCommandGroup) => group.id)
          }.width('100%').alignItems(HorizontalAlign.Start)
        }.width('100%').constraintSize({ maxHeight: 320 })
        Text(lumenCommandActive(this.groups, this.query, this.activeId)?.label ?? this.labels.noActive)
          .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkSoft)
        Flex({ wrap: FlexWrap.Wrap }) {
          LumenButton({ label: this.labels.previous, intent: LumenButtonIntent.Quiet,
            isDisabled: this.locked() || lumenCommandMove(this.groups, this.query, this.activeId, LumenCommandDirection.Previous) === undefined,
            onPress: () => this.move(LumenCommandDirection.Previous) })
          LumenButton({ label: this.labels.next, intent: LumenButtonIntent.Quiet,
            isDisabled: this.locked() || lumenCommandMove(this.groups, this.query, this.activeId, LumenCommandDirection.Next) === undefined,
            onPress: () => this.move(LumenCommandDirection.Next) })
          LumenButton({ label: this.labels.select,
            isDisabled: this.locked() || lumenCommandActive(this.groups, this.query, this.activeId) === undefined,
            onPress: () => this.activate(this.activeId) })
        }
      }
    }.width('100%').alignItems(HorizontalAlign.Start).onKeyEvent((event: KeyEvent) => this.handleKey(event))
  }
  build() {
    LumenSheet({ title: this.label, open: this.open, closeLabel: this.labels.close, focusCloseOnAppear: !this.autoFocus,
      onOpenChange: this.onOpenChange, content: this.commandContent })
  }
}
