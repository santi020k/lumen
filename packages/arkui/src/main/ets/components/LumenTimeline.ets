import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'

/** Native children remain individually accessible, including links and controls in each event. */
@Component
export struct LumenTimeline {
  @Require @Prop label: string = ''
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  build() {
    Column({ space: LumenSpacing.md }) {
      Text(this.label)
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize)
        .fontColor(this.lumenTheme.colors.ink)
      Column() { this.content() }.width('100%').alignItems(HorizontalAlign.Start)
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}

@Component
export struct LumenTimelineItem {
  @Prop isLast: boolean = false
  @State itemHeight: number = 0
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (!this.isLast) {
        Rect().width(2).height(Math.max(0, this.itemHeight - 7))
          .fill(this.lumenTheme.colors.line).position({ x: 5, y: 12 })
          .accessibilityLevel('no')
      }
      Circle().width(12).height(12).fill(this.lumenTheme.colors.surface)
        .stroke(this.lumenTheme.colors.brand).strokeWidth(2).position({ x: 0, y: 5 })
        .accessibilityLevel('no')
      Column() { this.content() }
        .width('100%').alignItems(HorizontalAlign.Start)
        .padding({ left: 24, bottom: this.isLast ? 0 : 20 })
        .onAreaChange((_old: Area, area: Area) => {
          const value = Number(area.height)
          if (Number.isFinite(value) && value >= 0) this.itemHeight = value
        })
    }.width('100%')
  }
}
