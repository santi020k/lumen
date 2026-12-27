import { lumenNativeLabel } from './NativeLabel'
import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenDisclosureDescription } from './Display'
import { lumenExpandableChevronRotation } from './ExpandableMotion'
import { LumenExpandableContent, lumenExpandableAnimation } from './ExpandableContent'
import { LumenIcon } from './LumenIcon'
import { lumenDisabledOpacity } from './Styles'

/**
 * Controlled disclosure; collapsed content is removed from layout and accessibility. The body
 * expands and fades unless the host's `lumenReducedMotion` AppStorage value is true or absent.
 */
@Component
export struct LumenDisclosure {
  @Require @Prop title: string = ''
  @Prop description: string = ''
  @Prop expanded: boolean = false
  @Prop isDisabled: boolean = false
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  onExpandedChange: (expanded: boolean) => void = (_expanded: boolean) => {}
  @StorageProp('lumenReducedMotion') reducedMotion: boolean = true
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  build() {
    Column() {
      Button({ type: ButtonType.Normal }) {
        Row({ space: LumenSpacing.md }) {
          Column({ space: LumenSpacing.xs }) {
            Text(this.title)
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.mdSize)
              .fontWeight(LumenTypography.semiboldWeight)
              .fontColor(this.lumenTheme.colors.ink)
            if (this.description.length > 0) {
              Text(this.description)
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.xsSize)
                .fontColor(this.lumenTheme.colors.inkMuted)
            }
          }
          .alignItems(HorizontalAlign.Start)
          .layoutWeight(1)
          Stack() { LumenIcon({ name: LumenIconName.ChevronDown, iconSize: 20 }) }
            .rotate({ angle: lumenExpandableChevronRotation(this.expanded) })
            .animation(lumenExpandableAnimation(this.reducedMotion))
            .accessibilityLevel('no-hide-descendants')
        }
        .padding(LumenSpacing.lg)
        .constraintSize({ minHeight: 56 })
      }
      .width('100%')
      .backgroundColor(Color.Transparent)
      .enabled(!this.isDisabled)
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
      .accessibilityText(this.title)
      .accessibilityDescription(lumenDisclosureDescription(this.expanded, this.description, this.expandedLabel, this.collapsedLabel))
      .onClick(() => { if (!this.isDisabled) this.onExpandedChange(!this.expanded) })
      LumenExpandableContent({ expanded: this.expanded }) {
        Column() { this.content() }
          .alignItems(HorizontalAlign.Start)
          .width('100%')
          .padding(LumenSpacing.lg)
      }
    }
    .width('100%')
    .backgroundColor(this.lumenTheme.colors.surface)
    .border({ width: 1, color: this.lumenTheme.colors.line })
    .borderRadius(LumenRadius.lg)
    .clip(true)
  }
}
