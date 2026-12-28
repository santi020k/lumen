import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { lumenExpandableAnimation } from './ExpandableContent'
import {
  lumenProgressLabel,
  lumenProgressSegmentFill,
  lumenProgressSegmentGap,
  lumenProgressSegments,
  lumenProgressSmoothing,
  lumenProgressValue
} from './Progress'

/**
 * Determinate native progress with the same value and maximum for drawing and accessibility.
 * `segments` splits the track into 1 (the plain track) through 24 equal rounded cells. Fill changes
 * animate unless the host's `lumenReducedMotion` AppStorage value is true or absent.
 */
@Component
export struct LumenProgress {
  @Prop value: number = 0
  @Prop max: number = 100
  @Prop label: string = 'Progress'
  @Prop segments: number = 1
  @State private trackWidth: number = 0
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @StorageProp('lumenReducedMotion') reducedMotion: boolean = true

  private progressOptions(): ProgressOptions<ProgressType.Linear> {
    const progress = lumenProgressValue(this.value, this.max)
    return { value: progress.value, total: progress.max, type: ProgressType.Linear }
  }

  private cellKeys(): string[] {
    const cells = lumenProgressSegments(this.segments)
    const keys: string[] = []
    for (let index = 0; index < cells; index += 1) keys.push(`${cells}:${index}`)
    return keys
  }

  @Builder
  nativeProgress(transparent: boolean) {
    Progress(this.progressOptions())
      .width('100%')
      .height(LumenSpacing.sm)
      .style({
        strokeWidth: LumenSpacing.sm,
        enableSmoothEffect: transparent ? false : lumenProgressSmoothing(this.reducedMotion)
      })
      .color(transparent ? Color.Transparent : this.lumenTheme.colors.brandSolid)
      .backgroundColor(transparent ? Color.Transparent : this.lumenTheme.colors.surfaceStrong)
      .accessibilityLevel('yes')
      .accessibilityText(lumenProgressLabel(this.label))
  }

  build() {
    if (lumenProgressSegments(this.segments) > 1) {
      // The transparent native bar keeps the range and label for assistive technology; the cells only draw.
      Stack({ alignContent: Alignment.Start }) {
        this.nativeProgress(true)
        Row({ space: lumenProgressSegmentGap(this.trackWidth, this.segments) }) {
          // Keys follow the cell, not its fill, so a value change updates and animates each cell in place.
          ForEach(this.cellKeys(), (_key: string, index: number) => {
            Stack({ alignContent: Alignment.Start }) {
              Row()
                .width(`${lumenProgressSegmentFill(this.value, this.max, this.segments, index) * 100}%`)
                .height('100%')
                .backgroundColor(this.lumenTheme.colors.brandSolid)
                .animation(lumenExpandableAnimation(this.reducedMotion))
            }
            .layoutWeight(1)
            .height('100%')
            .backgroundColor(this.lumenTheme.colors.surfaceStrong)
            .borderRadius(LumenSpacing.sm / 2)
            .clip(true)
          }, (key: string) => key)
        }
        .width('100%')
        .height(LumenSpacing.sm)
        .accessibilityLevel('no-hide-descendants')
      }
      .width('100%')
      .height(LumenSpacing.sm)
      .onAreaChange((_oldArea: Area, area: Area) => {
        const measured = Number(area.width)
        if (Number.isFinite(measured) && measured > 0) this.trackWidth = measured
      })
    } else {
      this.nativeProgress(false)
    }
  }
}
