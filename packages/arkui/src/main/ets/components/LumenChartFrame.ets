import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenChartLegend, LumenChartLabels, LumenChartModel, LumenChartPath, LumenChartRow, LumenChartTick, lumenChartColor, lumenChartHeight, lumenInvalidChart } from './Charts'
import { LumenExpandableContent } from './ExpandableContent'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent, LumenControlSize } from './Styles'

/** Shared native plot with a persistent textual data alternative and scalable native labels. */
@Component
export struct LumenChartFrame {
  @Prop model: LumenChartModel = lumenInvalidChart()
  @Prop label: string = 'Chart'
  @Prop chartHeight: number = 200
  @Prop showData: boolean = true
  @Prop labels: LumenChartLabels = new LumenChartLabels()
  @Prop showDomain: boolean = true
  @State expanded: boolean = true
  @State plotWidth: number = 0
  @State axisHeight: number = 40
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontWeight(LumenTypography.semiboldWeight)
        .fontColor(this.lumenTheme.colors.ink)
      if (!this.model.valid || this.model.empty) {
        Text(this.model.valid ? this.labels.empty : this.labels.invalid)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontColor(this.lumenTheme.colors.inkSoft)
      } else {
        Text(this.labels.formatSummary(this.model.rows.length, this.labels.formatValue(this.model.domain.min), this.labels.formatValue(this.model.domain.max)))
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize)
          .fontColor(this.lumenTheme.colors.inkSoft)
        Row() {
          if (this.showDomain && this.model.yTicks !== undefined) {
            Stack({ alignContent: Alignment.TopStart }) {
              ForEach(this.model.yTicks, (tick: LumenChartTick) => {
                Text(tick.label)
                  .fontFamily(this.lumenTheme.fontFamily)
                  .fontSize(LumenTypography.xsSize)
                  .fontColor(this.lumenTheme.colors.inkSoft)
                  .textAlign(TextAlign.End)
                  .width(64)
                  .maxLines(2)
                  .textOverflow({ overflow: TextOverflow.Ellipsis })
                  .position({ x: 0, y: tick.position * lumenChartHeight(this.chartHeight) })
                  .translate({ y: '-50%' })
              }, (tick: LumenChartTick) => tick.id)
            }
            .width(72)
            .height(lumenChartHeight(this.chartHeight))
          }
          Column() {
          Shape() {
          ForEach(this.model.paths, (path: LumenChartPath) => {
            Path()
              .commands(path.commands)
              .fill(path.filled ? lumenChartColor(path.tone, this.lumenTheme.colors, this.lumenTheme.isDark) : Color.Transparent)
              .stroke(lumenChartColor(path.tone, this.lumenTheme.colors, this.lumenTheme.isDark))
              .strokeWidth(`${path.strokeWidth}px`)
              .opacity(path.opacity)
              .accessibilityLevel('no')
          }, (path: LumenChartPath) => path.id)
        }
        .viewPort({ x: '0px', y: '0px', width: '1000px', height: '500px' })
        .width('100%')
        .height(lumenChartHeight(this.chartHeight))
        .accessibilityLevel('no-hide-descendants')
        .onAreaChange((_oldArea: Area, area: Area) => {
          const measured = Number(area.width)
          if (Number.isFinite(measured) && measured > 0) this.plotWidth = measured
        })
        if (this.model.xTicks !== undefined) {
          Stack({ alignContent: Alignment.TopStart }) {
            ForEach(this.model.xTicks, (tick: LumenChartTick) => {
              Text(tick.label)
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.xsSize)
                .fontColor(this.lumenTheme.colors.inkSoft)
                .textAlign(TextAlign.Center)
                .width(Math.min(80, this.plotWidth / 4))
                .maxLines(2)
                .textOverflow({ overflow: TextOverflow.Ellipsis })
                .position({ x: Math.max(0, Math.min(this.plotWidth - Math.min(80, this.plotWidth / 4), tick.position * this.plotWidth - Math.min(80, this.plotWidth / 4) / 2)), y: 0 })
                .onAreaChange((_oldArea: Area, area: Area) => {
                  const measured = Number(area.height)
                  if (Number.isFinite(measured) && measured > this.axisHeight) this.axisHeight = measured
                })
            }, (tick: LumenChartTick) => tick.id)
          }
          .width('100%')
          .height(this.axisHeight)
        }
          }
          .layoutWeight(1)
        }
        .width('100%')
        .alignItems(VerticalAlign.Top)
        if (this.showDomain && this.model.yTicks === undefined) {
          Row() {
            Text(this.labels.formatValue(this.model.domain.min))
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.xsSize)
              .fontColor(this.lumenTheme.colors.inkSoft)
            Blank()
            Text(this.labels.formatValue(this.model.domain.max))
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.xsSize)
              .fontColor(this.lumenTheme.colors.inkSoft)
          }
          .width('100%')
        }
      }
      if (this.model.valid && this.model.legend !== undefined) {
        Flex({ wrap: FlexWrap.Wrap }) {
          ForEach(this.model.legend, (item: LumenChartLegend) => {
            Row({ space: LumenSpacing.xs }) {
              Rect().width(12).height(12)
                .fill(lumenChartColor(item.tone, this.lumenTheme.colors, this.lumenTheme.isDark))
                .accessibilityLevel('no')
              Text(item.label).fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink)
            }.padding(LumenSpacing.xs)
          }, (item: LumenChartLegend) => item.id)
        }.width('100%')
      }
      if (this.showData && this.model.valid && this.model.rows.length > 0) {
        // One spaced child: the panel's own top padding replaces the frame spacing, so a closed
        // panel leaves no gap behind.
        Column() {
          LumenButton({
            label: this.expanded ? this.labels.hideData : this.labels.showData,
            intent: LumenButtonIntent.Quiet,
            controlSize: LumenControlSize.Sm,
            onPress: () => { this.expanded = !this.expanded }
          })
          LumenExpandableContent({ expanded: this.expanded }) {
            Column({ space: LumenSpacing.sm }) {
              ForEach(this.model.rows, (row: LumenChartRow) => {
                Text(row.label + ': ' + row.values)
                  .fontFamily(this.lumenTheme.fontFamily)
                  .fontSize(LumenTypography.smSize)
                  .fontColor(this.lumenTheme.colors.ink)
                  .width('100%')
              }, (row: LumenChartRow) => row.id)
            }
            .width('100%')
            .alignItems(HorizontalAlign.Start)
            .padding({ top: LumenSpacing.sm })
          }
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
