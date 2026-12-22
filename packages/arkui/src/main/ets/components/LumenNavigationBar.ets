import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { LumenNavigationItem, lumenNavigationItemsValid, lumenNavigationCanActivate, lumenNavigationBadge } from './Navigation'
import { lumenDisabledOpacity } from './Styles'

/** Peer destinations with explicit reselection, without owning application routing. */
@Component
export struct LumenNavigationBar {
  @Require @Prop label: string = ''
  @Prop items: LumenNavigationItem[] = []
  @Prop value: string = ''
  @Prop rail: boolean = false
  @Prop isDisabled: boolean = false
  @Prop selectedLabel: string = 'Selected'
  onValueChange: (id: string) => void = (_id: string) => {}
  onReselect: (id: string) => void = (_id: string) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column({ space: LumenSpacing.xs }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xsSize)
        .fontColor(this.lumenTheme.colors.inkSoft)
      Scroll() {
        if (this.rail) {
          Column({ space: LumenSpacing.xs }) {
            this.destinations()
          }.width('100%')
        } else {
          Row({ space: LumenSpacing.xs }) {
            this.destinations()
          }
        }
      }
      .scrollable(this.rail ? ScrollDirection.Vertical : ScrollDirection.Horizontal)
      .scrollBar(BarState.Auto)
      .width('100%')
    }
    .width('100%')
    .padding(LumenSpacing.sm)
    .backgroundColor(this.lumenTheme.colors.surface)
  }

  @Builder
  destinations() {
    if (lumenNavigationItemsValid(this.items)) {
      ForEach(this.items, (item: LumenNavigationItem) => {
        Button({ type: ButtonType.Normal }) {
          Column({ space: LumenSpacing.xs }) {
            Row({ space: LumenSpacing.xs }) {
              if (item.icon !== undefined) {
                LumenIcon({ name: this.value === item.id ? item.selectedIcon ?? item.icon ?? LumenIconName.Circle : item.icon ?? LumenIconName.Circle,
                  iconSize: 20, tint: this.value === item.id ? this.lumenTheme.colors.brand : this.lumenTheme.colors.inkSoft })
              }
              if (lumenNavigationBadge(item.badge).visible) {
                if (lumenNavigationBadge(item.badge).dot) {
                  Circle().width(8).height(8).fill(this.lumenTheme.colors.danger).accessibilityLevel('no')
                } else {
                  Text(lumenNavigationBadge(item.badge).text)
                    .fontFamily(this.lumenTheme.fontFamily)
                    .fontSize(LumenTypography.xsSize)
                    .fontColor(this.lumenTheme.colors.onDanger)
                    .backgroundColor(this.lumenTheme.colors.danger)
                    .padding({ left: LumenSpacing.xs, right: LumenSpacing.xs })
                    .borderRadius(LumenRadius.full)
                    .accessibilityLevel('no')
                }
              }
            }
            Text(item.label)
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.xsSize)
              .fontWeight(LumenTypography.semiboldWeight)
              .fontColor(this.value === item.id ? this.lumenTheme.colors.brand : this.lumenTheme.colors.inkSoft)
          }
          .padding(LumenSpacing.sm)
        }
        .constraintSize({ minWidth: 64, minHeight: 44 })
        .borderRadius(LumenRadius.sm)
        .backgroundColor(this.value === item.id ? this.lumenTheme.colors.brandSoft : Color.Transparent)
        .enabled(!this.isDisabled && item.disabled !== true)
        .opacity(this.isDisabled || item.disabled === true ? lumenDisabledOpacity : 1)
        .accessibilityText(item.label)
        .accessibilityDescription((this.value === item.id ? this.selectedLabel + '. ' : '') + lumenNavigationBadge(item.badge).label)
        .onClick(() => {
          if (!lumenNavigationCanActivate(this.items, item.id, this.isDisabled)) return
          if (this.value === item.id) this.onReselect(item.id)
          else this.onValueChange(item.id)
        })
      }, (item: LumenNavigationItem) => item.id)
    }
  }
}
