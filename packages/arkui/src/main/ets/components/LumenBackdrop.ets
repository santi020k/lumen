import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenArtworkPath, LumenArtworkTone, LumenBackdropIntensity, LumenBackdropVariant, lumenArtworkColor, lumenBackdropOpacity, lumenBackdropPaths } from './Artwork'

/** Ambient artwork is a noninteractive background; child controls retain native semantics. */
@Component
export struct LumenBackdrop {
  @Prop variant: LumenBackdropVariant = LumenBackdropVariant.Aurora
  @Prop intensity: LumenBackdropIntensity = LumenBackdropIntensity.Medium
  @Prop tone: LumenArtworkTone = LumenArtworkTone.Brand
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  private color(): string { return lumenArtworkColor(this.lumenTheme.colors, this.tone) }

  @Builder artwork() {
    Shape() {
      ForEach(lumenBackdropPaths(this.variant), (path: LumenArtworkPath) => {
        Path().commands(path.commands)
          .fill(path.filled ? this.color() : Color.Transparent)
          .stroke(path.filled ? Color.Transparent : this.color())
          .strokeWidth('0.4px').opacity(path.opacity * lumenBackdropOpacity(this.intensity))
          .accessibilityLevel('no')
      }, (path: LumenArtworkPath) => path.commands)
    }
    .viewPort({ x: '0px', y: '0px', width: '100px', height: '100px' })
    .width('100%').height('100%')
    .hitTestBehavior(HitTestMode.None)
    .accessibilityLevel('no-hide-descendants')
  }

  build() {
    Column() { this.content() }
      .width('100%')
      .constraintSize({ minHeight: 160 })
      .background(this.artwork)
      .clip(true)
  }
}
