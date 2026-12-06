import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { lumenFormLabel, lumenFormMessage } from './FormControls'
import { announceLumenFormMessage } from './FormAccessibility'

/** Field context keeps the child control's own native semantics and focus. */
@Component
export struct LumenFieldGroup {
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop @Watch('validationChanged') errorMessage: string = ''
  @Prop required: boolean = false
  @Prop requiredLabel: string = 'Required'
  @Prop announcesValidation: boolean = true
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

  build() {
    Column({ space: LumenSpacing.xs }) {
      if (this.label.length > 0) {
        Text(lumenFormLabel(this.label, this.required, this.requiredLabel))
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.smSize)
          .fontWeight(LumenTypography.semiboldWeight)
          .fontColor(this.lumenTheme.colors.ink)
      }
      this.content()
      if (lumenFormMessage(this.description, this.errorMessage).length > 0) {
        Text(lumenFormMessage(this.description, this.errorMessage))
          .fontFamily(this.lumenTheme.fontFamily)
          .fontSize(LumenTypography.xsSize)
          .fontColor(this.errorMessage.length > 0 ? this.lumenTheme.colors.danger : this.lumenTheme.colors.inkSoft)
      }
    }
    .alignItems(HorizontalAlign.Start)
    .width('100%')
  }
}
