import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'

/** Controlled native modal sheet with an always-available close action. */
@Component
export struct LumenSheet {
  @Require @Prop title: string = ''
  @Prop description: string = ''
  @Prop open: boolean = false
  @Prop closeLabel: string = 'Close'
  @Prop focusCloseOnAppear: boolean = true
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent
  @State mounted: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder sheetContent() {
    Column({ space: LumenSpacing.md }) {
      Row({ space: LumenSpacing.sm }) {
        Text(this.title)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.lgSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
          .layoutWeight(1)
        LumenButton({ label: this.closeLabel, intent: LumenButtonIntent.Quiet, onPress: () => this.onOpenChange(false) })
          .defaultFocus(this.focusCloseOnAppear)
      }.width('100%')
      if (this.description.length > 0) {
        Text(this.description)
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontColor(this.lumenTheme.colors.inkSoft)
      }
      this.content()
    }
    .padding(LumenSpacing.lg)
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .backgroundColor(this.lumenTheme.colors.surface)
  }

  build() {
    Blank().width(0).height(0)
      .bindSheet(this.mounted && this.open && this.title.trim().length > 0, this.sheetContent, {
        height: SheetSize.FIT_CONTENT, showClose: false,
        backgroundColor: this.lumenTheme.colors.surface,
        onWillDismiss: (_action: DismissSheetAction) => this.onOpenChange(false)
      })
      .onAppear(() => { this.mounted = true })
      .onDisAppear(() => { this.mounted = false })
  }
}
