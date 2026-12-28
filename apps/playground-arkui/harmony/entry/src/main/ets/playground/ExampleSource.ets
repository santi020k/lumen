import { util } from '@kit.ArkTS'
import { LumenDisclosure, LumenText } from '@santi020k/lumen-arkui'
import { CodeBlock } from './ComponentEditor'
import { PlaygroundCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import { catalogEntries, CatalogEntry } from './PlaygroundState'

/** Read only the selected example, from the same snapshot as the running component. */
@Component
export struct ExampleSource {
  @Require @Prop componentId: string = ''
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @State expanded: boolean = false
  @State source: string = ''

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private loadSource(): string {
    const entry = catalogEntries.find((item: CatalogEntry) => item.id === this.componentId)
    const manager = this.getUIContext().getHostContext()?.resourceManager

    if (entry === undefined || manager === undefined) return ''

    try {
      const bytes = manager.getRawFileContentSync(`examples/ArkUI${entry.label}Example.txt`)
      return util.TextDecoder.create('utf-8').decodeToString(bytes)
    } catch (error) {
      return ''
    }
  }

  build() {
    LumenDisclosure({
      title: this.copy().exampleSource,
      expanded: this.expanded,
      expandedLabel: this.copy().expandedLabel,
      collapsedLabel: this.copy().collapsedLabel,
      onExpandedChange: (expanded: boolean) => {
        if (expanded) this.source = this.loadSource()
        this.expanded = expanded
      }
    }) {
      Column({ space: 12 }) {
        if (this.source.length > 0) {
          CodeBlock({ code: this.source })
        } else {
          LumenText({ text: this.copy().sourceUnavailable })
        }
      }
      .width('100%')
      .alignItems(HorizontalAlign.Start)
    }
  }
}
