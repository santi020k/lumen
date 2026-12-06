import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenAIStatus } from './LumenAIStatus'
import { LumenText } from './LumenText'
import { LumenTextVariant } from './Styles'

/** Ordered native horizontal collection; provide named thumbnails and sibling reorder controls. */
@Component
export struct LumenMediaFilmstrip {
  @Require @Prop label: string = ''
  @Require @Prop selectionLabel: string = ''
  @BuilderParam content: () => void = this.emptyContent
  @Builder emptyContent() {}
  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      LumenAIStatus({ text: this.selectionLabel })
      Scroll() { Row({ space: LumenSpacing.sm }) { this.content() }.alignItems(VerticalAlign.Top) }
        .scrollable(ScrollDirection.Horizontal).scrollBar(BarState.Auto).width('100%').accessibilityText(this.label)
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
