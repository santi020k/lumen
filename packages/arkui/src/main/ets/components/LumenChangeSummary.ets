import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenColorMix, LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import {
  LumenChangeSummaryItem,
  LumenChangeSummaryLabels,
  LumenChangeSummaryRow,
  lumenChangeSummaryDefaultLabels,
  lumenChangeSummaryRowLabel,
  lumenChangeSummaryRows
} from './DisplayModels'
import { lumenColorWithAlpha } from './Styles'

/**
 * A static before-and-after review list. Changed rows strike the old value and set the new one at full ink;
 * unchanged rows recede. Each row reads as one element: the field, its state, then both values. It doesn't
 * compare values; the host marks what changed. Repeated items are kept. `content` holds trailing actions.
 */
@Component
export struct LumenChangeSummary {
  @Prop items: LumenChangeSummaryItem[] = []
  /** The heading and the section's accessible name. */
  @Prop label: string = 'Changes'
  /** Localized count text under the heading, such as "2 of 3 fields changed". */
  @Prop summary: string = ''
  @Prop beforeLabel: string = lumenChangeSummaryDefaultLabels.beforeLabel
  @Prop afterLabel: string = lumenChangeSummaryDefaultLabels.afterLabel
  @Prop changedLabel: string = lumenChangeSummaryDefaultLabels.changedLabel
  @Prop unchangedLabel: string = lumenChangeSummaryDefaultLabels.unchangedLabel
  /** Localizes the sentence each row announces. */
  formatRow: (item: LumenChangeSummaryItem, labels: LumenChangeSummaryLabels) => string = lumenChangeSummaryRowLabel
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private labels(): LumenChangeSummaryLabels {
    return {
      beforeLabel: this.beforeLabel,
      afterLabel: this.afterLabel,
      changedLabel: this.changedLabel,
      unchangedLabel: this.unchangedLabel
    }
  }

  private borderColor(): string {
    return lumenColorWithAlpha(this.lumenTheme.colors.line, LumenColorMix.cardBorder)
  }

  @Builder valueColumn(label: string, text: string, item: LumenChangeSummaryItem, after: boolean) {
    Column() {
      Text(label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xsSize)
        .lineHeight(16)
        .fontColor(this.lumenTheme.colors.inkMuted)
        .margin({ bottom: 2 })
      Text(text)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .lineHeight(20)
        .fontWeight(after && item.changed ? 500 : 400)
        .fontColor(after && item.changed ? this.lumenTheme.colors.ink : this.lumenTheme.colors.inkMuted)
        .decoration({
          type: !after && item.changed ? TextDecorationType.LineThrough : TextDecorationType.None,
          color: lumenColorWithAlpha(this.lumenTheme.colors.danger, 0.7)
        })
    }
    .layoutWeight(1)
    .alignItems(HorizontalAlign.Start)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Column() {
        Text(this.label)
          .fontFamily(this.lumenTheme.headingFamily)
          .fontSize(15)
          .lineHeight(21)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
        if (this.summary.trim().length > 0) {
          Text(this.summary)
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize)
            .lineHeight(20)
            .fontColor(this.lumenTheme.colors.inkMuted)
            .margin({ top: 2 })
        }
      }
      .alignItems(HorizontalAlign.Start)

      if (this.items.length > 0) {
        Column() {
          ForEach(lumenChangeSummaryRows(this.items), (row: LumenChangeSummaryRow) => {
            Column({ space: LumenSpacing.xs }) {
              Text(row.item.label)
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.smSize)
                .lineHeight(20)
                .fontWeight(LumenTypography.semiboldWeight)
                .fontColor(this.lumenTheme.colors.ink)
              Text(row.item.changed ? this.changedLabel : this.unchangedLabel)
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.xsSize)
                .lineHeight(18)
                .fontWeight(500)
                .fontColor(row.item.changed ? this.lumenTheme.colors.brand : this.lumenTheme.colors.inkMuted)
                .backgroundColor(row.item.changed ? this.lumenTheme.colors.brandSoft : this.lumenTheme.colors.surfaceMuted)
                .borderRadius(LumenRadius.full)
                .padding({ left: 6, right: 6 })
              Row({ space: LumenSpacing.lg }) {
                this.valueColumn(this.beforeLabel, row.item.before, row.item, false)
                this.valueColumn(this.afterLabel, row.item.after, row.item, true)
              }
              .width('100%')
              .alignItems(VerticalAlign.Top)
            }
            .width('100%')
            .alignItems(HorizontalAlign.Start)
            .padding({ left: LumenSpacing.lg, right: LumenSpacing.lg, top: LumenSpacing.md, bottom: LumenSpacing.md })
            .border({ width: { top: row.first ? 0 : 1 }, color: this.borderColor() })
            .accessibilityGroup(true)
            .accessibilityText(this.formatRow(row.item, this.labels()))
            .accessibilityLevel('yes')
          }, (row: LumenChangeSummaryRow) => row.key)
        }
        .width('100%')
        .backgroundColor(this.lumenTheme.colors.surface)
        .border({ width: 1, color: this.borderColor() })
        .borderRadius(LumenRadius.md)
        .clip(true)
      }
      this.content()
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .accessibilityGroup(false)
    .accessibilityText(this.label.trim())
    .accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'auto')
  }
}
