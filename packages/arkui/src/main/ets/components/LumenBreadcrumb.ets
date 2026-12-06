import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { LumenButton } from './LumenButton'
import { LumenBreadcrumbItem, lumenNavigationItemsValid, lumenBreadcrumbCanActivate } from './Navigation'
import { LumenButtonIntent, LumenControlSize } from './Styles'

@Component
export struct LumenBreadcrumb {
  @Prop label: string = 'Breadcrumb'
  @Prop currentLabel: string = 'Current page'
  @Prop items: LumenBreadcrumbItem[] = []
  @Prop isDisabled: boolean = false
  onNavigate: (id: string) => void = (_id: string) => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column({ space: LumenSpacing.xs }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xsSize)
        .fontColor(this.lumenTheme.colors.inkSoft)
      Flex({ wrap: FlexWrap.Wrap, alignItems: ItemAlign.Center }) {
        if (lumenNavigationItemsValid(this.items)) {
          ForEach(this.items, (item: LumenBreadcrumbItem, index: number) => {
            if (index > 0) { LumenIcon({ name: LumenIconName.ChevronRight, iconSize: 16 }) }
            if (index === this.items.length - 1) {
              Text(item.label)
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.smSize)
                .fontWeight(LumenTypography.semiboldWeight)
                .fontColor(this.lumenTheme.colors.ink)
                .padding(LumenSpacing.sm)
                .accessibilityDescription(this.currentLabel)
            } else {
              LumenButton({ label: item.label, intent: LumenButtonIntent.Quiet, controlSize: LumenControlSize.Sm,
                isDisabled: this.isDisabled || item.disabled === true,
                onPress: () => { if (lumenBreadcrumbCanActivate(this.items, item.id, this.isDisabled)) this.onNavigate(item.id) } })
            }
          }, (item: LumenBreadcrumbItem) => item.id)
        }
      }
      .width('100%')
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
