import { LengthMetrics } from '@kit.ArkUI'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenButtonGroupOrientation } from './Display'

/** A wrapping group that preserves every child action's native semantics. */
@Component
export struct LumenButtonGroup {
  @Prop orientation: LumenButtonGroupOrientation = LumenButtonGroupOrientation.Horizontal
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  build() {
    Flex({
      direction: this.orientation === LumenButtonGroupOrientation.Vertical ? FlexDirection.Column : FlexDirection.Row,
      wrap: FlexWrap.Wrap,
      alignItems: ItemAlign.Center,
      space: { main: LengthMetrics.vp(LumenSpacing.sm), cross: LengthMetrics.vp(LumenSpacing.sm) }
    }) {
      this.content()
    }
  }
}
