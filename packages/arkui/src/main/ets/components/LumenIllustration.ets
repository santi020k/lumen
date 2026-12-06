import { LumenIllustrationVariant, lumenIllustrationPaths } from '../graphics/Illustrations.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenGraphics } from '../tokens/Tokens.generated'
import { LumenArtworkSize, LumenArtworkTone, lumenArtworkCircle, lumenArtworkColor, lumenIllustrationDimension } from './Artwork'

/** Canonical empty, success, error, and offline scenes; decorative unless labeled. */
@Component
export struct LumenIllustration {
  @Prop variant: LumenIllustrationVariant = LumenIllustrationVariant.Empty
  @Prop artworkSize: LumenArtworkSize = LumenArtworkSize.Md
  @Prop tone: LumenArtworkTone = LumenArtworkTone.Auto
  @Prop label: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private color(): string { return lumenArtworkColor(this.lumenTheme.colors, this.tone, this.variant) }

  build() {
    Shape() {
      Path().commands(lumenArtworkCircle(60, 60, 48))
        .fill(this.color()).stroke(Color.Transparent).opacity(LumenGraphics.washOpacity)
        .accessibilityLevel('no')
      ForEach(lumenIllustrationPaths(this.variant), (commands: string) => {
        Path().commands(commands)
          .fill(Color.Transparent).stroke(this.color())
          .strokeWidth(`${LumenGraphics.standardStrokeWidth}px`)
          .strokeLineCap(LineCapStyle.Round).strokeLineJoin(LineJoinStyle.Round)
          .accessibilityLevel('no')
      }, (commands: string) => commands)
    }
    .viewPort({ x: '0px', y: '0px', width: '120px', height: '120px' })
    .width(lumenIllustrationDimension(this.artworkSize))
    .height(lumenIllustrationDimension(this.artworkSize))
    .accessibilityGroup(true)
    .accessibilityText(this.label)
    .accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'no-hide-descendants')
  }
}
