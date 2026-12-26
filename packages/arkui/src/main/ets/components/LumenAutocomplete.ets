import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldVariant, LumenLabelPlacement, lumenFieldLabelInside } from './FormAppearance'
import { LumenFormOption, lumenFormEditable, lumenFormOptions, lumenFormSelection } from './FormControls'
import { LumenButton } from './LumenButton'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFormInput } from './LumenFormInput'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenButtonIntent, lumenDisabledOpacity } from './Styles'

/** Host-owned asynchronous results; inline native buttons retain editable input focus and selection. */
@Component
export struct LumenAutocomplete {
  @Prop query: string = ''
  @Prop value: string = ''
  @Prop label: string = ''
  @Prop placeholder: string = ''
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop resultsErrorMessage: string = ''
  @Prop options: LumenFormOption[] = []
  @Prop loading: boolean = false
  @Prop loadingLabel: string = 'Loading results'
  @Prop emptyLabel: string = 'No results'
  @Prop retryLabel: string = 'Retry'
  @Prop dismissLabel: string = 'Close results'
  @Prop @Watch('availabilityChanged') isDisabled: boolean = false
  @Prop @Watch('availabilityChanged') readOnly: boolean = false
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  onQueryChange: (value: string) => void = (_value: string) => {}
  onValueChange: (value: string) => void = (_value: string) => {}
  onRetry?: () => void
  @State private expanded: boolean = false
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private availabilityChanged(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) this.expanded = false
  }

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  private choose(option: LumenFormOption): void {
    if (this.loading || this.resultsErrorMessage.length > 0 ||
      !lumenFormSelection('', option.value, this.options, this.isDisabled, this.readOnly)) return
    this.onQueryChange(option.label)
    if (this.value !== option.value) this.onValueChange(option.value)
    this.expanded = false
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage,
      labelPlacement: this.labelPlacement, labelVisible: !this.labelInside(), inFieldSet: this.inFieldSet,
      controlFocused: this.focused }) {
      LumenFormInput({ value: this.query, label: this.label, placeholder: this.placeholder, description: this.description,
        errorMessage: this.errorMessage, isDisabled: this.isDisabled, readOnly: this.readOnly,
        fieldVariant: this.fieldVariant, labelInside: this.labelInside(), frameless: this.inFieldSet,
        onInputFocus: () => {
          this.focused = true
          if (lumenFormEditable(this.isDisabled, this.readOnly)) this.expanded = true
        },
        onInputBlur: () => { this.focused = false },
        onValueChange: (value: string) => {
          if (lumenFormEditable(this.isDisabled, this.readOnly)) {
            this.onQueryChange(value)
            this.expanded = true
          }
        } })
      if (this.expanded && lumenFormEditable(this.isDisabled, this.readOnly)) {
        Column({ space: LumenSpacing.sm }) {
          if (this.loading) {
            LumenFormStatus({ message: this.loadingLabel })
          } else if (this.resultsErrorMessage.length > 0) {
            LumenFormStatus({ message: this.resultsErrorMessage, isError: true })
            if (this.onRetry !== undefined) {
              LumenButton({ label: this.retryLabel, intent: LumenButtonIntent.Quiet, onPress: () => {
                if (lumenFormEditable(this.isDisabled, this.readOnly) && !this.loading) this.onRetry?.()
              } })
            }
          } else if (this.options.length === 0) {
            LumenFormStatus({ message: this.emptyLabel })
          } else {
            Scroll() {
              Column({ space: LumenSpacing.xs }) {
                ForEach(lumenFormOptions(this.options), (option: LumenFormOption) => {
                  Button({ type: ButtonType.Normal, stateEffect: true }) {
                    Column({ space: LumenSpacing.xs }) {
                      Text(option.label)
                        .fontFamily(this.lumenTheme.fontFamily)
                        .fontSize(LumenTypography.smSize)
                        .fontColor(this.lumenTheme.colors.ink)
                      if ((option.description ?? '').length > 0) {
                        Text(option.description ?? '')
                          .fontFamily(this.lumenTheme.fontFamily)
                          .fontSize(LumenTypography.xsSize)
                          .fontColor(this.lumenTheme.colors.inkSoft)
                      }
                    }
                    .alignItems(HorizontalAlign.Start)
                    .width('100%')
                    .padding(LumenSpacing.md)
                  }
                  .width('100%')
                  .constraintSize({ minHeight: 44 })
                  .borderRadius(LumenRadius.sm)
                  .backgroundColor(this.value === option.value ? this.lumenTheme.colors.brandSoft : this.lumenTheme.colors.surface)
                  .enabled(!(option.disabled ?? false))
                  .opacity(option.disabled ? lumenDisabledOpacity : 1)
                  .accessibilityText(option.label)
                  .accessibilityDescription(option.description ?? '')
                  .onClick(() => this.choose(option))
                }, (option: LumenFormOption) => option.value)
              }
            }
            .width('100%')
            .constraintSize({ maxHeight: 240 })
          }
          LumenButton({ label: this.dismissLabel, intent: LumenButtonIntent.Quiet,
            onPress: () => { this.expanded = false } })
        }
        .width('100%')
        .padding(LumenSpacing.sm)
        .borderRadius(LumenRadius.md)
        .borderWidth(1)
        .borderColor(this.lumenTheme.colors.line)
        .backgroundColor(this.lumenTheme.colors.surface)
      }
    }
  }
}
