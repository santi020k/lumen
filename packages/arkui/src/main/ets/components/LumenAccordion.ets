import { lumenNativeLabel } from './NativeLabel'
import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenIcon } from './LumenIcon'
import { LumenAccordionItem, LumenAccordionType, LumenAccordionVariant, LumenAccordionIcon, lumenAccordionValid, lumenAccordionExpanded, lumenAccordionToggle } from './Accordion'
import { lumenExpandableChevronRotation, lumenExpandablePlusState } from './ExpandableMotion'
import { LumenExpandableContent, lumenExpandableAnimation } from './ExpandableContent'
import { lumenDisabledOpacity } from './Styles'

/**
 * Controlled disclosure collection; closed content is removed from layout and accessibility.
 * Bodies expand and fade unless the host's `lumenReducedMotion` AppStorage value is true or absent.
 */
@Component
export struct LumenAccordion {
  @Require @Prop label: string = ''
  @Prop items: LumenAccordionItem[] = []
  @Prop expandedIds: string[] = []
  @Prop type: LumenAccordionType = LumenAccordionType.Multiple
  @Prop variant: LumenAccordionVariant = LumenAccordionVariant.Default
  @Prop icon: LumenAccordionIcon = LumenAccordionIcon.Chevron
  @Prop isDisabled: boolean = false
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  onExpandedChange: (ids: string[]) => void = (_ids: string[]) => {}
  @Builder emptyContent(_item: LumenAccordionItem) {}
  @BuilderParam content: (item: LumenAccordionItem) => void = this.emptyContent
  @StorageProp('lumenReducedMotion') reducedMotion: boolean = true
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  private expanded(id: string): boolean { return lumenAccordionExpanded(this.items, this.expandedIds, this.type).includes(id) }
  private indicatorTint(id: string): string { return this.expanded(id) ? this.lumenTheme.colors.ink : this.lumenTheme.colors.inkMuted }
  build() {
    Column({ space: this.variant === LumenAccordionVariant.Default ? LumenSpacing.md : 0 }) {
      Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink)
      if (lumenAccordionValid(this.items)) {
        ForEach(this.items, (item: LumenAccordionItem) => {
          Column() {
            Button({ type: ButtonType.Normal }) {
              Row({ space: LumenSpacing.md }) {
                if (this.variant === LumenAccordionVariant.Flush) {
                  Rect().width(3).height(20).fill(this.lumenTheme.colors.brand).radius(2)
                    .opacity(this.expanded(item.id) ? 1 : 0)
                    .animation(lumenExpandableAnimation(this.reducedMotion))
                    .accessibilityLevel('no')
                }
                Column({ space: LumenSpacing.xs }) {
                  Text(item.title).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.mdSize)
                    .fontWeight(LumenTypography.semiboldWeight)
                    .fontColor(this.variant === LumenAccordionVariant.Hairline && this.expanded(item.id) ? this.lumenTheme.colors.brand : this.lumenTheme.colors.ink)
                  if ((item.description ?? '').length > 0) {
                    Text(item.description ?? '').fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkSoft)
                  }
                }.alignItems(HorizontalAlign.Start).layoutWeight(1)
                if (this.icon !== LumenAccordionIcon.None) {
                  Stack() {
                    if (this.icon === LumenAccordionIcon.Plus) {
                      LumenIcon({ name: LumenIconName.Minus, iconSize: 16, tint: this.indicatorTint(item.id) })
                      Stack() { LumenIcon({ name: LumenIconName.Minus, iconSize: 16, tint: this.indicatorTint(item.id) }) }
                        .rotate({ angle: lumenExpandablePlusState(this.expanded(item.id)).rotation })
                        .opacity(lumenExpandablePlusState(this.expanded(item.id)).opacity)
                        .animation(lumenExpandableAnimation(this.reducedMotion))
                    } else {
                      Stack() { LumenIcon({ name: LumenIconName.ChevronDown, iconSize: 16, tint: this.indicatorTint(item.id) }) }
                        .rotate({ angle: lumenExpandableChevronRotation(this.expanded(item.id)) })
                        .animation(lumenExpandableAnimation(this.reducedMotion))
                    }
                  }
                    .width(32).height(32).borderRadius(LumenRadius.full)
                    .backgroundColor(this.variant === LumenAccordionVariant.Default ? (this.expanded(item.id) ? this.lumenTheme.colors.surfaceStrong : this.lumenTheme.colors.surfaceMuted) : Color.Transparent)
                    .animation(lumenExpandableAnimation(this.reducedMotion))
                    .accessibilityLevel('no-hide-descendants')
                }
              }.padding(LumenSpacing.lg).width('100%').constraintSize({ minHeight: this.variant === LumenAccordionVariant.Flush ? 64 : 56 })
            }
            .width('100%').backgroundColor(Color.Transparent).borderRadius(0)
            .enabled(!this.isDisabled && item.disabled !== true)
            .opacity(this.isDisabled || item.disabled === true ? lumenDisabledOpacity : 1)
            .accessibilityText(item.title)
            .accessibilityDescription(`${this.expanded(item.id) ? this.expandedLabel : this.collapsedLabel}. ${item.description ?? ''}`)
            .onClick(() => {
              const next = lumenAccordionToggle(this.items, this.expandedIds, item.id, this.type, this.isDisabled)
              if (next !== undefined) this.onExpandedChange(next)
            })
            LumenExpandableContent({ expanded: this.expanded(item.id) }) {
              Column() { this.content(item) }.width('100%').alignItems(HorizontalAlign.Start)
                .padding({ left: LumenSpacing.lg, right: LumenSpacing.lg, bottom: LumenSpacing.lg })
            }
          }
          .width('100%').alignItems(HorizontalAlign.Start)
          .backgroundColor(this.variant === LumenAccordionVariant.Default ? this.lumenTheme.colors.surface : Color.Transparent)
          .borderRadius(this.variant === LumenAccordionVariant.Default ? LumenRadius.lg : 0)
          .border({ width: { top: 1, bottom: 1, left: this.variant === LumenAccordionVariant.Default ? 1 : 0,
            right: this.variant === LumenAccordionVariant.Default ? 1 : 0 }, color: this.lumenTheme.colors.line })
          .clip(true)
        }, (item: LumenAccordionItem) => item.id)
      }
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
