import { accessibility } from '@kit.AccessibilityKit'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFormErrors, LumenSummaryRow, lumenSummaryRows } from './FormState'
import { LumenButton } from './LumenButton'
import { createLumenRadioGroupFallback } from './Selection'
import { LumenButtonIntent } from './Styles'

/** The heading takes focus when errors first appear. A correction never steals focus. */
@Component
export struct LumenErrorSummary {
  @Require @Prop heading: string = ''
  @Prop errors: LumenFormErrors = { fields: [], form: [] }
  @Prop focusOnAppear: boolean = true
  onSelectError?: (name: string) => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  private readonly headingId: string = `lumen-errors-${createLumenRadioGroupFallback()}`

  private focusHeading(): void {
    if (!this.focusOnAppear) return
    const context = this.getUIContext()
    context.getFocusController().requestFocus(this.headingId)
    const bundle = context.getHostContext()?.applicationInfo.name
    if (!bundle) return
    const event = new accessibility.EventInfo('requestFocusForAccessibility', bundle, 'common')
    event.customId = this.headingId
    accessibility.sendAccessibilityEvent(event).catch(() => {
      console.warn('Lumen: the error summary could not receive accessibility focus.')
    })
  }

  build() {
    if (lumenSummaryRows(this.errors).length > 0) {
      Column({ space: LumenSpacing.sm }) {
        Text(this.heading)
          .id(this.headingId)
          .focusable(true)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.mdSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
          .onAppear(() => { this.focusHeading() })
        ForEach(lumenSummaryRows(this.errors), (row: LumenSummaryRow) => {
          if (row.name.length > 0 && this.onSelectError !== undefined) {
            LumenButton({ label: row.message, intent: LumenButtonIntent.Quiet,
              onPress: () => { this.onSelectError?.(row.name) } })
          } else {
            Text(row.message)
              .fontFamily(this.lumenTheme.fontFamily)
              .fontSize(LumenTypography.smSize)
              .fontColor(this.lumenTheme.colors.ink)
          }
        }, (row: LumenSummaryRow, index: number) => `${index}-${row.name.length}-${row.name}-${row.message}`)
      }
      .alignItems(HorizontalAlign.Start)
      .width('100%')
      .padding(LumenSpacing.md)
      .border({ width: 1, color: this.lumenTheme.colors.danger })
      .borderRadius(LumenRadius.md)
      .backgroundColor(this.lumenTheme.colors.surface)
    }
  }
}
