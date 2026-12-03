import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenPromptComposerState, limitLumenPromptEdit, lumenPromptComposerState } from './AI'
import { LumenButton } from './LumenButton'
import { LumenButtonGroup } from './LumenButtonGroup'
import { LumenButtonIntent } from './Styles'

/** Controlled editor. The host owns submissions, cancellation, pending state, and clearing text. */
@Component
export struct LumenPromptComposer {
  @Require @Prop value: string = ''
  @Prop label: string = 'Message'
  @Prop placeholder: string = 'Ask a question'
  @Prop sendLabel: string = 'Send'
  @Prop stopLabel: string = 'Stop'
  @Prop countLabel: string = 'characters'
  @Prop maxLength: number = 4000
  @Prop pending: boolean = false
  @Prop isDisabled: boolean = false
  @Require onValueChange: (value: string) => void = (_value: string) => {}
  @Require onSubmit: (text: string) => void = (_text: string) => {}
  onStop?: () => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private state(): LumenPromptComposerState {
    return lumenPromptComposerState(this.value, this.maxLength, this.pending, this.isDisabled)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      Text(this.label).fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink)
      TextArea({ text: this.value, placeholder: this.placeholder })
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.mdSize).fontColor(this.lumenTheme.colors.ink)
        .placeholderColor(this.lumenTheme.colors.inkMuted)
        .backgroundColor(this.lumenTheme.colors.surface)
        .width('100%').constraintSize({ minHeight: 120, maxHeight: 320 })
        .maxLength(this.state().limit)
        .enabled(!this.isDisabled)
        .accessibilityDescription(this.label)
        .onChange((edited: string) => {
          if (this.isDisabled) return
          const next = limitLumenPromptEdit(this.value, edited, this.state().limit)
          if (next !== this.value) this.onValueChange(next)
        })
      Text(`${this.value.length}/${this.state().limit} ${this.countLabel}`)
        .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
        .fontColor(this.lumenTheme.colors.inkMuted)
      LumenButtonGroup() {
        LumenButton({ label: this.sendLabel, isDisabled: !this.state().canSend,
          onPress: () => { if (this.state().canSend) this.onSubmit(this.value.trim()) } })
        if (this.state().stopVisible) {
          LumenButton({ label: this.stopLabel, intent: LumenButtonIntent.Secondary,
            isDisabled: !this.state().canStop || this.onStop === undefined,
            onPress: () => { if (this.state().canStop) this.onStop?.() } })
        }
      }
    }
    .alignItems(HorizontalAlign.Start).width('100%')
    .padding(LumenSpacing.md)
    .backgroundColor(this.lumenTheme.colors.surface)
    .border({ width: 1, color: this.lumenTheme.colors.line }).borderRadius(LumenRadius.lg)
  }
}
