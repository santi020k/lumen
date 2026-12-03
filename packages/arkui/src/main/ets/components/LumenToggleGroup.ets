import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'
import { LumenToggleGroupItem, lumenToggleGroupItems, lumenToggleGroupChange } from './EverydayDisplay'
import { LumenToggleButton } from './LumenToggleButton'

/** Independent controlled choices. Native Tab traversal skips disabled controls; no custom arrow roving. */
@Component
export struct LumenToggleGroup {
  @Require @Prop label: string = ''
  @Prop items: LumenToggleGroupItem[] = []
  @Prop value: string[] = []
  @Prop isDisabled: boolean = false
  @Require onValueChange: (value: string[]) => void = (_value: string[]) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  private change(item: LumenToggleGroupItem, pressed: boolean): void {
    if (this.isDisabled || item.disabled === true || this.value.includes(item.value) === pressed) return
    this.onValueChange(lumenToggleGroupChange(this.items, this.value, item.value, pressed, this.isDisabled))
  }
  build() {
    Flex({ wrap: FlexWrap.Wrap, space: { main: LengthMetrics.vp(LumenSpacing.xs), cross: LengthMetrics.vp(LumenSpacing.xs) } }) {
      ForEach(lumenToggleGroupItems(this.items), (item: LumenToggleGroupItem) => {
        LumenToggleButton({ label: item.label, iconName: item.iconName, pressed: this.value.includes(item.value), isDisabled: this.isDisabled || item.disabled === true,
          onPressedChange: (pressed: boolean) => { this.change(item, pressed) } })
      }, (item: LumenToggleGroupItem) => item.value)
    }.padding(LumenSpacing.xs).backgroundColor(this.lumenTheme.colors.surface)
      .border({ width: 1, color: this.lumenTheme.colors.line }).borderRadius(LumenRadius.md)
      .accessibilityGroup(false).accessibilityText(this.label).accessibilityLevel('yes')
  }
}
