import { LengthMetrics } from '@kit.ArkUI'
import { LumenSpacing } from '../tokens/Tokens.generated'
import { lumenWorkspaceRail } from './Display'
import { LumenCard } from './LumenCard'
import { LumenSectionHeader } from './LumenSectionHeader'
import { LumenSurface } from './LumenSurface'
import { LumenCardVariant, LumenSurfacePadding, LumenSurfaceTone } from './Styles'

/** Separate heading actions and body controls. Width is measured inside the host's layout. */
@Component
export struct LumenWorkspacePanel {
  @Require @Prop title: string = ''
  @Prop description: string = ''
  @Prop rail: boolean = false
  @Prop padded: boolean = true
  @Prop fontScale: number = 1
  @State private panelWidth: number = 0
  @Builder emptyContent() {}
  @BuilderParam actions: () => void = this.emptyContent
  @BuilderParam content: () => void = this.emptyContent

  private sideBySide(): boolean {
    return lumenWorkspaceRail(this.rail, this.panelWidth, this.fontScale)
  }

  build() {
    Column() {
      LumenCard({ variant: LumenCardVariant.Muted, inset: LumenSurfacePadding.Sm, fillsWidth: true }) {
        Flex({ direction: this.sideBySide() ? FlexDirection.Row : FlexDirection.Column,
          alignItems: ItemAlign.Start, space: { main: LengthMetrics.vp(LumenSpacing.sm) } }) {
          Column() {
            LumenSurface({ inset: LumenSurfacePadding.Lg, fillsWidth: true }) {
              Column({ space: LumenSpacing.sm }) {
                LumenSectionHeader({ title: this.title, subtitle: this.description })
                this.actions()
              }.width('100%').alignItems(HorizontalAlign.Start)
            }
          }.width(this.sideBySide() ? 248 : '100%').flexShrink(0)
          Column() {
            LumenSurface({ inset: this.padded ? LumenSurfacePadding.Lg : LumenSurfacePadding.None,
              fillsWidth: true, tone: LumenSurfaceTone.Canvas }) {
              Column({ space: LumenSpacing.lg }) {
                this.content()
              }.width('100%').alignItems(HorizontalAlign.Start)
            }
          }.width('100%').flexShrink(this.sideBySide() ? 1 : 0)
        }.width('100%')
      }
    }.width('100%').onAreaChange((_old: Area, area: Area) => {
      this.panelWidth = Number(area.width)
    })
  }
}
