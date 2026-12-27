import { LumenCard, LumenText, LumenTextTone, LumenTextVariant } from '@santi020k/lumen-arkui'
import { PlaygroundKeys, PlaygroundRoutes, pushRecent } from './PlaygroundState'

/** Opens a catalog example and records it as the most recent shortcut. */
export const openComponent = (stack: NavPathStack, id: string): void => {
  AppStorage.setOrCreate<string>(PlaygroundKeys.recentItems, pushRecent(AppStorage.get<string>(PlaygroundKeys.recentItems) ?? '', id))
  stack.pushPathByName(PlaygroundRoutes.component, id)
}

/** A titled card that groups one interactive demo and its controls. */
@Component
export struct StudioSection {
  @Prop title: string = ''
  @Prop subtitle: string = ''
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  build() {
    LumenCard({ fillsWidth: true }) {
      Column({ space: 16 }) {
        Column({ space: 4 }) {
          LumenText({ text: this.title, variant: LumenTextVariant.Title })
          if (this.subtitle.length > 0) {
            LumenText({ text: this.subtitle, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
          }
        }
        .alignItems(HorizontalAlign.Start)
        this.content()
      }
      .width('100%')
      .alignItems(HorizontalAlign.Start)
    }
  }
}
