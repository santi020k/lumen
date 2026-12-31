import { lumenNativeLabel } from './NativeLabel'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenExpandableContent } from './ExpandableContent'
import { LumenBadge } from './LumenBadge'
import { LumenButton } from './LumenButton'
import { LumenPopover } from './LumenPopover'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextTone } from './Styles'
import { lumenSectionHasHelp } from './Display'

/** Readable section identity with independently accessible trailing actions. */
@Component
export struct LumenSectionHeader {
  @Require @Prop title: string = ''
  @Prop subtitle: string = ''
  @Prop count: string = ''
  @Prop helpLabel: string = ''
  @Prop helpMessage: string = ''
  @Prop inlineHelp: boolean = false
  @Prop expandedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_expanded'), 'Expanded')
  @Prop collapsedLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_collapsed'), 'Collapsed')
  @Prop closeLabel: string = lumenNativeLabel(this.getUIContext(), $r('app.string.lumen_close'), 'Close')
  @State private helpOpen: boolean = false
  @State private needsInline: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam actions: () => void = this.emptyContent

  build() {
    Row({ space: LumenSpacing.lg }) {
      Column({ space: LumenSpacing.xs }) {
        Text(this.title).fontFamily(this.lumenTheme.headingFamily)
          .fontSize(LumenTypography.xlSize).fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
        if (this.count.length > 0) {
          LumenBadge({ label: this.count })
        }
        if (this.subtitle.length > 0) {
          Text(this.subtitle).fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkMuted)
        }
        if (lumenSectionHasHelp(this.helpLabel, this.helpMessage)) {
          if (this.inlineHelp || this.needsInline) {
            Column() {
              LumenButton({ label: this.helpLabel, intent: LumenButtonIntent.Quiet,
                onPress: () => { this.helpOpen = !this.helpOpen } })
                .accessibilityDescription(this.helpOpen ? this.expandedLabel : this.collapsedLabel)
              LumenExpandableContent({ expanded: this.helpOpen }) {
                Column() { LumenText({ text: this.helpMessage, tone: LumenTextTone.Soft }) }
                  .padding({ top: LumenSpacing.xs })
              }
            }.width('100%').alignItems(HorizontalAlign.Start)
          } else {
            LumenPopover({ label: this.helpLabel, open: this.helpOpen, closeLabel: this.closeLabel,
              expandedLabel: this.expandedLabel, collapsedLabel: this.collapsedLabel,
              onOpenChange: (open: boolean) => { this.helpOpen = open },
              onPresentationError: () => { this.needsInline = true } }) {
              LumenText({ text: this.helpMessage, tone: LumenTextTone.Soft })
            }
          }
        }
      }
      .alignItems(HorizontalAlign.Start)
      .layoutWeight(1)
      Column() { this.actions() }.constraintSize({ maxWidth: '45%' })
    }
    .alignItems(VerticalAlign.Top)
    .width('100%')
  }
}
