import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenLabelPlacement } from './FormAppearance'
import { lumenFormLabel, lumenFormMessage } from './FormControls'
import { announceLumenFormMessage } from './FormAccessibility'
import { LumenFieldCell } from './LumenFieldCell'
import { LumenFieldRow } from './LumenFieldRow'

/** Field context keeps the child control's own native semantics and focus. */
@Component
export struct LumenFieldGroup {
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop @Watch('validationChanged') errorMessage: string = ''
  @Prop required: boolean = false
  @Prop requiredLabel: string = 'Required'
  @Prop announcesValidation: boolean = true
  /**
   * `Start` puts the label beside the control in wide layouts. `Inside` needs the frame of the control
   * itself, so set it on a Lumen field; the group keeps its own label on top.
   */
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Turn off when the control shows the label itself. Validation announcements keep the label. */
  @Prop labelVisible: boolean = true
  /** Draws the group as a `LumenFieldSet` cell. */
  @Prop inFieldSet: boolean = false
  /** Whether the control has focus, so its `LumenFieldSet` cell can show the ring. */
  @Prop controlFocused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  private validationChanged(): void {
    if (!this.announcesValidation || this.errorMessage.trim().length === 0) return
    const context = this.getUIContext().getHostContext()
    if (context === undefined) return
    announceLumenFormMessage(`${this.label}. ${this.errorMessage}`, context.applicationInfo.name)
  }

  private visibleLabel(): string {
    if (!this.labelVisible || this.label.length === 0) return ''
    return lumenFormLabel(this.label, this.required, this.requiredLabel)
  }

  @Builder
  supportingMessage() {
    if (lumenFormMessage(this.description, this.errorMessage).length > 0) {
      Text(lumenFormMessage(this.description, this.errorMessage))
        .fontFamily(this.lumenTheme.fontFamily)
        .fontSize(LumenTypography.xsSize)
        .fontColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger : this.lumenTheme.colors.inkSoft)
    }
  }

  build() {
    if (this.inFieldSet) {
      LumenFieldCell({ label: this.visibleLabel(), message: lumenFormMessage(this.description, this.errorMessage),
        invalid: this.errorMessage.length > 0, messageIsError: this.errorMessage.length > 0, focused: this.controlFocused }) {
        this.content()
      }
    } else if (this.labelPlacement === LumenLabelPlacement.Start && this.visibleLabel().length > 0) {
      LumenFieldRow({ label: this.visibleLabel() }) {
        this.content()
        this.supportingMessage()
      }
    } else {
      Column({ space: LumenSpacing.xs }) {
        if (this.visibleLabel().length > 0) {
          Text(this.visibleLabel())
            .fontFamily(this.lumenTheme.fontFamily)
            .fontSize(LumenTypography.smSize)
            .fontWeight(LumenTypography.semiboldWeight)
            .fontColor(this.lumenTheme.colors.ink)
        }
        this.content()
        this.supportingMessage()
      }
      .alignItems(HorizontalAlign.Start)
      .width('100%')
    }
  }
}
