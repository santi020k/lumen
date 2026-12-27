import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenTypography } from '../tokens/Tokens.generated'
import { LumenAvatarSize, lumenAvatarFallback, lumenAvatarRadius, lumenAvatarSize } from './Display'

/**
 * Labeled identity or decorative image with a visible fallback during loading and errors. Set
 * `rounded` for a rounded square with the medium radius token instead of a circle.
 */
@Component
export struct LumenAvatar {
  @Prop @Watch('resetImage') source: ResourceStr | undefined = undefined
  @Prop fallback: string = '?'
  @Prop label: string = ''
  @Prop avatarSize: LumenAvatarSize = LumenAvatarSize.Md
  @Prop rounded: boolean = false
  @State private imageFailed: boolean = false
  @State private imageReady: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  resetImage(): void { this.imageFailed = false; this.imageReady = false }

  build() {
    Stack() {
      Text(lumenAvatarFallback(this.fallback))
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(this.avatarSize === LumenAvatarSize.Lg ? LumenTypography.lgSize : LumenTypography.smSize)
        .fontWeight(LumenTypography.semiboldWeight)
        .fontColor(this.lumenTheme.colors.ink)
        .accessibilityLevel('no')
      if (this.source !== undefined && !this.imageFailed) {
        Image(this.source)
          .width('100%').height('100%')
          .objectFit(ImageFit.Cover)
          .draggable(false)
          .opacity(this.imageReady ? 1 : 0)
          .onComplete(() => { this.imageReady = true })
          .onError(() => { this.imageFailed = true })
          .accessibilityLevel('no')
      }
    }
    .width(lumenAvatarSize(this.avatarSize))
    .height(lumenAvatarSize(this.avatarSize))
    .backgroundColor(this.lumenTheme.colors.surfaceMuted)
    .border({ width: 1, color: this.lumenTheme.colors.line })
    .borderRadius(lumenAvatarRadius(this.avatarSize, this.rounded, LumenRadius.md))
    .clip(true)
    .accessibilityGroup(true)
    .accessibilityText(this.label)
    .accessibilityLevel(this.label.trim().length > 0 ? 'yes' : 'no-hide-descendants')
  }
}
