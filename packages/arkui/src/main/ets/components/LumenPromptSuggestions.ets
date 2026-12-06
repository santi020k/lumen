import { LumenPromptSuggestion, LumenResolvedPromptSuggestion, normalizeLumenPromptSuggestions } from './AI'
import { LumenButtonGroup } from './LumenButtonGroup'
import { LumenChip } from './LumenChip'
import { LumenText } from './LumenText'
import { LumenTextTone, LumenTextVariant } from './Styles'

/** Wrapping starter prompts. Empty suggestions produce no visual or accessible group. */
@Component
export struct LumenPromptSuggestions {
  @Prop suggestions: LumenPromptSuggestion[] = []
  @Prop label: string = 'Suggested prompts'
  @Prop isDisabled: boolean = false
  @Require onSelect: (value: string) => void = (_value: string) => {}

  private items(): LumenResolvedPromptSuggestion[] { return normalizeLumenPromptSuggestions(this.suggestions) }

  build() {
    Column({ space: 8 }) {
      if (this.items().length > 0) {
        LumenText({ text: this.label, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
        LumenButtonGroup() {
          ForEach(this.items(), (item: LumenResolvedPromptSuggestion) => {
            LumenChip({ label: item.label, isDisabled: this.isDisabled,
              onPress: () => { if (!this.isDisabled) this.onSelect(item.value) } })
          }, (item: LumenResolvedPromptSuggestion) => item.key)
        }
      }
    }
    .alignItems(HorizontalAlign.Start)
  }
}
