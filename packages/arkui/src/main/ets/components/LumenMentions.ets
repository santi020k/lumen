import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenFieldFrame, LumenFieldVariant, lumenFieldFrame, lumenFieldUsesDefaultControl } from './FormAppearance'
import { LumenMentionOption, LumenMentionsValue, LumenMentionsDraft, isLumenMentionsSelectionValid, resolveLumenMentionQuery, filterLumenMentionOptions, insertLumenMention } from './Mentions'
import { LumenButton } from './LumenButton'
import { LumenText } from './LumenText'
import { LumenButtonIntent, LumenTextVariant } from './Styles'

/** UTF-16 selection and text are emitted together. Suggestions never replace an IME composition. */
@Component
export struct LumenMentions {
  @Prop @Require label: string
  @Prop @Watch('valueChanged') value: LumenMentionsValue = { text: '', selection: { start: 0, end: 0 } }
  @Prop options: LumenMentionOption[] = []
  @Prop trigger: string = '@'
  @Prop placeholder: string = ''
  @Prop emptyLabel: string = 'No matching mentions.'
  @Prop loadingLabel: string = 'Loading suggestions…'
  @Prop invalidLabel: string = 'Text selection is invalid.'
  @Prop isDisabled: boolean = false
  @Prop readOnly: boolean = false
  @Prop loading: boolean = false
  @Prop errorMessage: string = ''
  /** The label stays on top, because suggestions and status share its column. */
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Require onValueChange: (value: LumenMentionsValue) => void = (_value: LumenMentionsValue): void => {}
  @State private composing: boolean = false
  @State private focused: boolean = false
  private controller: TextAreaController = new TextAreaController()
  private draft: LumenMentionsDraft = new LumenMentionsDraft({ text: '', selection: { start: 0, end: 0 } })
  private pendingSelection: boolean = true
  private applyingSelection: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  aboutToAppear(): void { this.draft.acceptHost(this.value) }
  private valueChanged(): void { this.draft.acceptHost(this.value); this.pendingSelection = true }
  onDidBuild(): void {
    if (this.pendingSelection && !this.composing && isLumenMentionsSelectionValid(this.value)) {
      this.pendingSelection = false
      this.applyingSelection = true
      this.controller.setTextSelection(this.value.selection.start, this.value.selection.end)
      this.applyingSelection = false
    }
  }
  private frame(): LumenFieldFrame {
    return lumenFieldFrame(this.lumenTheme.colors, {
      variant: this.fieldVariant,
      frameless: false,
      labelInside: false,
      invalid: this.errorMessage.length > 0,
      // The default box keeps its own edge on focus; the other looks need a visible focus state.
      focused: this.focused && !lumenFieldUsesDefaultControl(this.fieldVariant, false, false),
      restBorder: this.lumenTheme.colors.line,
      minHeight: 100,
      horizontalPadding: LumenSpacing.md,
      verticalPadding: LumenSpacing.md
    })
  }
  private editable(): boolean { return !this.isDisabled && !this.readOnly }
  private matches(): LumenMentionOption[] {
    return filterLumenMentionOptions(this.options, resolveLumenMentionQuery(this.value, this.trigger)).slice()
  }
  private emit(next: LumenMentionsValue): void {
    if (!this.editable() || !isLumenMentionsSelectionValid(next)) return
    if (next.text !== this.value.text || next.selection.start !== this.value.selection.start || next.selection.end !== this.value.selection.end) this.onValueChange(next)
  }
  private choose(id: string): void {
    if (!this.editable() || this.composing || this.loading || this.errorMessage) return
    const option = this.matches().find((candidate: LumenMentionOption) => candidate.id === id)
    if (option === undefined) return
    const next = insertLumenMention(this.draft.value(), option, this.trigger)
    if (next !== null) this.emit(next)
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      TextArea({ text: this.value.text, placeholder: this.placeholder, controller: this.controller })
        .width('100%').constraintSize({ minHeight: this.frame().minHeight })
        .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.mdSize)
        .fontColor(this.lumenTheme.colors.ink).backgroundColor(this.frame().background)
        .placeholderFont({ family: this.lumenTheme.fontFamily }).placeholderColor(this.lumenTheme.colors.inkMuted)
        .padding({
          left: this.frame().horizontalPadding,
          right: this.frame().horizontalPadding,
          top: this.frame().topPadding,
          bottom: this.frame().bottomPadding
        })
        .border({
          width: {
            top: this.frame().sideWidth,
            right: this.frame().sideWidth,
            bottom: this.frame().bottomWidth,
            left: this.frame().sideWidth
          },
          color: {
            top: this.frame().sideColor,
            right: this.frame().sideColor,
            bottom: this.frame().bottomColor,
            left: this.frame().sideColor
          }
        })
        .borderRadius(this.frame().radius)
        .enabled(this.editable())
        .accessibilityText(this.label).accessibilityDescription(this.errorMessage)
        .onChange((text: string, preview?: PreviewText) => {
          this.composing = preview !== undefined && preview.value.length > 0
          if (this.composing || !this.editable()) return
          const caret = Math.max(0, Math.min(text.length, this.controller.getCaretOffset().index))
          const next = this.draft.edit(text, caret)
          if (next !== null) this.emit(next)
        })
        .onFocus(() => { this.focused = true })
        .onBlur(() => { this.focused = false })
        .onTextSelectionChange((start: number, end: number) => {
          if (!this.composing && !this.applyingSelection) {
            const next = this.draft.select(start, end)
            if (next !== null) this.emit(next)
          }
        })
      if (!isLumenMentionsSelectionValid(this.value)) { LumenText({ text: this.invalidLabel }) }
      if (this.errorMessage.length > 0) {
        LumenText({ text: this.errorMessage })
      } else if (this.loading) {
        LumenText({ text: this.loadingLabel })
      } else if (!this.composing && this.editable() && resolveLumenMentionQuery(this.value, this.trigger) !== null) {
        if (this.matches().length === 0) { LumenText({ text: this.emptyLabel }) }
        ForEach(this.matches(), (option: LumenMentionOption) => {
          LumenButton({ label: option.label, intent: LumenButtonIntent.Quiet, isDisabled: option.disabled === true,
            onPress: () => this.choose(option.id)
          })
        }, (option: LumenMentionOption) => option.id)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}
