import { url } from '@kit.ArkTS'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'
import { lumenCitationCandidate } from './AI'
import { LumenChip } from './LumenChip'

/** Safe absolute web link; explicit host opening replaces the native default navigation. */
@Component
export struct LumenSourceCitation {
  @Require @Prop @Watch('refreshHref') label: string = ''
  @Prop @Watch('refreshHref') href: string = ''
  @Prop isDisabled: boolean = false
  @Require onOpen: (href: string) => void = (_href: string) => {}
  @State private parsedHref: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  aboutToAppear(): void { this.refreshHref() }
  private safeHref(): string {
    const candidate = lumenCitationCandidate(this.href)
    if (candidate === undefined || this.label.trim().length === 0) return ''
    try {
      const parsed = url.URL.parseURL(candidate)
      if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || parsed.username.length > 0 || parsed.password.length > 0 || parsed.hostname.length === 0) return ''
      return parsed.href
    } catch { return '' }
  }
  refreshHref(): void { this.parsedHref = this.safeHref() }

  build() {
    Row() {
      if (this.parsedHref.length > 0) {
        Hyperlink(this.parsedHref, this.label)
        .color(this.lumenTheme.colors.inkSoft)
        .padding({ left: LumenSpacing.md, right: LumenSpacing.md })
        .constraintSize({ minHeight: 44 })
        .backgroundColor(this.lumenTheme.colors.surfaceMuted)
        .borderRadius(LumenRadius.full)
        .enabled(!this.isDisabled)
        .accessibilityText(this.label)
        .onClick((event: ClickEvent) => {
          event.preventDefault()
          const href = this.safeHref()
          if (!this.isDisabled && href.length > 0) this.onOpen(href)
        })
      } else {
        LumenChip({ label: this.label })
      }
    }
    .constraintSize({ maxWidth: '100%' })
  }
}
