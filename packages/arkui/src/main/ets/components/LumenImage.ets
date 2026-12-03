import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenImageFit, LumenImageRadius, lumenImageAspectRatio, lumenImageRadius } from './Display'
import { LumenSpinner } from './LumenSpinner'
import { LumenText } from './LumenText'
import { LumenTextTone, LumenTextVariant } from './Styles'

/** Native source with bounded geometry, loading/error feedback and one optional accessible label. */
@Component
export struct LumenImage {
  @Require @Prop @Watch('resetImage') source: ResourceStr = ''
  @Prop label: string = ''
  @Prop decorative: boolean = false
  @Prop fit: LumenImageFit = LumenImageFit.Cover
  @Prop imageAspectRatio: number = 1
  @Prop cornerRadius: LumenImageRadius = LumenImageRadius.Lg
  @Prop loadingLabel: string = 'Loading image'
  @Prop errorLabel: string = 'Image unavailable'
  @State private loading: boolean = true
  @State private failed: boolean = false
  onLoad?: () => void
  onError?: () => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  resetImage(): void { this.loading = true; this.failed = false }
  private isDecorative(): boolean { return this.decorative || this.label.trim().length === 0 }

  build() {
    Stack() {
      Image(this.source)
        .width('100%').height('100%')
        .objectFit(this.fit === LumenImageFit.Contain ? ImageFit.Contain : ImageFit.Cover)
        .draggable(false)
        .opacity(this.loading || this.failed ? 0 : 1)
        .accessibilityLevel('no')
        .onComplete(() => {
          if (this.loading && !this.failed) { this.loading = false; this.onLoad?.() }
        })
        .onError(() => {
          if (!this.failed) { this.loading = false; this.failed = true; this.onError?.() }
        })
      if (this.failed) {
        LumenText({ text: this.errorLabel, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
      } else if (this.loading) {
        LumenSpinner({ decorative: true })
      }
    }
    .width('100%')
    .aspectRatio(lumenImageAspectRatio(this.imageAspectRatio))
    .backgroundColor(this.lumenTheme.colors.surfaceMuted)
    .borderRadius(lumenImageRadius(this.cornerRadius))
    .clip(true)
    .accessibilityGroup(true)
    .accessibilityText(this.label)
    .accessibilityDescription(this.failed ? this.errorLabel : this.loading ? this.loadingLabel : '')
    .accessibilityLevel(this.isDecorative() ? 'no-hide-descendants' : 'yes')
  }
}
