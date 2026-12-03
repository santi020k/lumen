import { LumenSpacing } from '../tokens/Tokens.generated'

/** Flexible row slots preserve each leading or trailing control's native accessibility. */
@Component
export struct LumenListRow {
  @Builder emptyContent() {}
  @BuilderParam leading: () => void = this.emptyContent
  @BuilderParam content: () => void = this.emptyContent
  @BuilderParam trailing: () => void = this.emptyContent

  build() {
    Row({ space: LumenSpacing.md }) {
      this.leading()
      Column() { this.content() }
        .alignItems(HorizontalAlign.Start)
        .layoutWeight(1)
      Column() { this.trailing() }
        .constraintSize({ maxWidth: '45%' })
    }
    .width('100%')
    .constraintSize({ minHeight: 56 })
    .padding({ left: LumenSpacing.lg, right: LumenSpacing.lg, top: LumenSpacing.md, bottom: LumenSpacing.md })
  }
}
