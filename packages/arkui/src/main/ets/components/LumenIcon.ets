import { LumenIconName, LumenIconPath, LumenIconVector, lumenIconVector } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { lumenIconAccessibilityLevel, lumenIconColor, lumenIconSize } from './Icon'
import { LumenTextTone } from './Styles'

/** Shared vector artwork. An optional native image source retains its original colors. */
@Component
export struct LumenIcon {
  @Prop name: LumenIconName = LumenIconName.CircleQuestionMark
  @Prop iconSize: number = 20
  @Prop tone: LumenTextTone = LumenTextTone.Default
  @Prop tint: string = ''
  @Prop label: string = ''
  @Prop source: Resource | undefined = undefined
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  artwork(vector: LumenIconVector) {
    Shape() {
      ForEach(vector.paths, (path: LumenIconPath) => {
        Path()
          .commands(path.commands)
          .fill(path.filled ? lumenIconColor(this.lumenTheme.colors, this.tone, this.tint) : Color.Transparent)
          .stroke(lumenIconColor(this.lumenTheme.colors, this.tone, this.tint))
          .strokeWidth(`${path.strokeWidth}px`)
          .strokeLineCap(LineCapStyle.Round)
          .strokeLineJoin(LineJoinStyle.Round)
          .accessibilityLevel('no')
      }, (_path: LumenIconPath, index: number) => `${this.name}-${index}`)
    }
    .viewPort({
      x: `${vector.minX}px`,
      y: `${vector.minY}px`,
      width: `${vector.dimension}px`,
      height: `${vector.dimension}px`
    })
    .width(lumenIconSize(this.iconSize))
    .height(lumenIconSize(this.iconSize))
    .accessibilityText(this.label)
    .accessibilityLevel(lumenIconAccessibilityLevel(this.label))
  }

  build() {
    if (this.source !== undefined) {
      Image(this.source)
        .width(lumenIconSize(this.iconSize))
        .height(lumenIconSize(this.iconSize))
        .objectFit(ImageFit.Contain)
        .draggable(false)
        .accessibilityText(this.label)
        .accessibilityLevel(lumenIconAccessibilityLevel(this.label))
    } else {
      this.artwork(lumenIconVector(this.name))
    }
  }
}
