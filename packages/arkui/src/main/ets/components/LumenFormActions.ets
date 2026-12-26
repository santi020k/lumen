import { LengthMetrics } from '@kit.ArkUI'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { lumenFormActionsBeside } from './FormAppearance'
import { lumenFontScale } from './FormMetrics'
import { LumenFormStatus } from './LumenFormStatus'

/** The buttons that end a form, with an announced status before them. */
@Component
export struct LumenFormActions {
  @Prop status: string = ''
  /** Styles the row as a bottom bar. Place it after the scrolling content; it doesn't pin itself. */
  @Prop sticky: boolean = false
  @State private actionsWidth: number = 0
  @State private fontScale: number = 1
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  private beside(): boolean {
    return this.status.length > 0 && lumenFormActionsBeside(this.actionsWidth, this.fontScale)
  }

  @Builder
  actions() {
    Flex({
      direction: this.beside() ? FlexDirection.Row : FlexDirection.Column,
      alignItems: this.beside() ? ItemAlign.Center : ItemAlign.Start,
      space: { main: LengthMetrics.vp(this.beside() ? LumenSpacing.lg : LumenSpacing.sm) }
    }) {
      if (this.status.length > 0) {
        Column() {
          LumenFormStatus({ message: this.status })
        }
        .alignItems(HorizontalAlign.Start)
        .layoutWeight(this.beside() ? 1 : 0)
      }
      Flex({
        wrap: FlexWrap.Wrap,
        justifyContent: FlexAlign.End,
        alignItems: ItemAlign.Center,
        space: { main: LengthMetrics.vp(LumenSpacing.sm), cross: LengthMetrics.vp(LumenSpacing.sm) }
      }) {
        this.content()
      }
      .width(this.beside() ? 'auto' : '100%')
      .flexShrink(0)
    }
    .width('100%')
    .height('auto')
    .onAreaChange((_oldArea: Area, area: Area) => {
      this.actionsWidth = Number(area.width)
      this.fontScale = lumenFontScale(this.getUIContext())
    })
  }

  build() {
    if (this.sticky) {
      Column() {
        this.actions()
      }
      .width('100%')
      .padding({ left: LumenSpacing.lg, right: LumenSpacing.lg, top: LumenSpacing.md, bottom: LumenSpacing.md })
      .backgroundColor(this.lumenTheme.colors.canvas)
      .borderWidth({ top: 1 })
      .borderColor(this.lumenTheme.colors.line)
      .expandSafeArea([SafeAreaType.SYSTEM], [SafeAreaEdge.BOTTOM])
    } else {
      this.actions()
    }
  }
}
