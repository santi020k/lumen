import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'
import { LumenMessageSender } from './AI'
import { LumenText } from './LumenText'

/** Sender-aligned content; nested links and actions remain independent accessibility nodes. */
@Component
export struct LumenMessage {
  @Prop sender: LumenMessageSender = LumenMessageSender.Assistant
  @Prop text: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  @BuilderParam avatar: () => void = this.emptyContent
  @BuilderParam content: () => void = this.emptyContent

  @Builder bubble() {
    Column({ space: LumenSpacing.sm }) {
      if (this.text.length > 0) { LumenText({ text: this.text }) }
      this.content()
    }
    .alignItems(HorizontalAlign.Start)
    .constraintSize({ maxWidth: '85%' })
    .padding({ left: 14, right: 14, top: LumenSpacing.md, bottom: LumenSpacing.md })
    .backgroundColor(this.sender === LumenMessageSender.User ? this.lumenTheme.colors.surfaceMuted : this.lumenTheme.colors.surface)
    .borderRadius(LumenRadius.lg + 4)
  }

  build() {
    Row({ space: LumenSpacing.sm }) {
      if (this.sender === LumenMessageSender.Assistant) { this.avatar() }
      this.bubble()
      if (this.sender === LumenMessageSender.User) { this.avatar() }
    }
    .width('100%')
    .justifyContent(this.sender === LumenMessageSender.User ? FlexAlign.End : FlexAlign.Start)
    .alignItems(VerticalAlign.Top)
  }
}
