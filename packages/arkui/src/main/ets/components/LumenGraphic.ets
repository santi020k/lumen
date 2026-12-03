import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenArtworkPath, LumenArtworkSize, LumenArtworkTone, LumenGraphicVariant, lumenArtworkColor, lumenGraphicDimension, lumenGraphicPaths } from './Artwork'

/** Token-aware static framing around application-provided artwork. */
@Component
export struct LumenGraphic {
  @Prop variant: LumenGraphicVariant = LumenGraphicVariant.Orbit
  @Prop artworkSize: LumenArtworkSize = LumenArtworkSize.Md
  @Prop tone: LumenArtworkTone = LumenArtworkTone.Brand
  @Prop label: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  private color(): string { return lumenArtworkColor(this.lumenTheme.colors, this.tone) }

  build() {
    Stack() {
      Shape() {
        ForEach(lumenGraphicPaths(this.variant), (path: LumenArtworkPath) => {
          Path().commands(path.commands)
            .fill(path.filled ? this.color() : Color.Transparent)
            .stroke(path.filled ? Color.Transparent : this.color())
            .strokeWidth('0.5px').opacity(path.opacity)
            .accessibilityLevel('no')
        }, (path: LumenArtworkPath) => path.commands)
      }
      .viewPort({ x: '0px', y: '0px', width: '100px', height: '100px' })
      .width('100%').height('100%')
      .accessibilityLevel('no-hide-descendants')
      this.content()
    }
    .width(lumenGraphicDimension(this.artworkSize))
    .height(lumenGraphicDimension(this.artworkSize))
    .clip(true)
    .accessibilityGroup(true)
    .accessibilityText(this.label)
    .accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'no-hide-descendants')
  }
}
