import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenTabItem, lumenTabIndex, lumenNavigationCanActivate } from './Navigation'
import { lumenDisabledOpacity } from './Styles'

/** Controlled native tab list. Only the selected panel is composed. */
@Component
export struct LumenTabs {
  @Require @Prop label: string = ''
  @Prop items: LumenTabItem[] = []
  @Prop value: string = ''
  @Prop isDisabled: boolean = false
  onValueChange: (id: string) => void = (_id: string) => {}
  @Builder emptyPanel(_id: string) {}
  @BuilderParam panel: (id: string) => void = this.emptyPanel
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder tabLabel(item: LumenTabItem) {
    Text(item.label)
      .fontFamily(this.lumenTheme.fontFamily)
      .fontSize(LumenTypography.smSize)
      .fontWeight(LumenTypography.semiboldWeight)
      .fontColor(this.value === item.id ? this.lumenTheme.colors.brand : this.lumenTheme.colors.inkSoft)
      .padding(LumenSpacing.md)
      .constraintSize({ minHeight: 44 })
      .opacity(this.isDisabled || item.disabled === true ? lumenDisabledOpacity : 1)
      .enabled(!this.isDisabled && item.disabled !== true)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.ink)
      if (lumenTabIndex(this.items, this.value) >= 0) {
        Tabs({ index: lumenTabIndex(this.items, this.value) }) {
          ForEach(this.items, (item: LumenTabItem) => {
            TabContent() {
              if (this.value === item.id) { this.panel(item.id) }
            }
            .tabBar(this.tabLabel(item))
          }, (item: LumenTabItem) => item.id)
        }
        .barMode(BarMode.Scrollable)
        .scrollable(false)
        .animationDuration(0)
        .width('100%')
        .layoutWeight(1)
        .onContentWillChange((_current: number, coming: number): boolean => {
          const item = this.items[coming]
          if (item === undefined) return false
          if (item.id === this.value) return true
          if (lumenNavigationCanActivate(this.items, item.id, this.isDisabled)) this.onValueChange(item.id)
          return false
        })
      }
    }
    .width('100%')
    .height('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
