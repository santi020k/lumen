import { LumenIconName } from '../icons/Icons.generated'
import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenFieldVariant, LumenLabelPlacement, lumenFieldLabelInside } from './FormAppearance'
import { LumenFormOption, lumenFormEditable, lumenFormOptions, lumenFormSelection, lumenMultiSelection } from './FormControls'
import { LumenButton } from './LumenButton'
import { LumenCheckbox } from './LumenCheckbox'
import { LumenFieldGroup } from './LumenFieldGroup'
import { LumenFieldTrigger } from './LumenFieldTrigger'
import { LumenFormStatus } from './LumenFormStatus'
import { LumenIcon } from './LumenIcon'
import { LumenSearchField } from './LumenSearchField'
import { LumenButtonIntent, lumenDisabledOpacity } from './Styles'

/** Native sheet with host-filtered results and retained, independently removable selections. */
@Component
export struct LumenMultiSelect {
  @Prop values: string[] = []
  @Prop query: string = ''
  @Prop options: LumenFormOption[] = []
  @Prop label: string = ''
  @Prop description: string = ''
  @Prop errorMessage: string = ''
  @Prop resultsErrorMessage: string = ''
  @Prop loading: boolean = false
  @Prop loadingLabel: string = 'Loading options'
  @Prop emptyLabel: string = 'No matching options'
  @Prop retryLabel: string = 'Retry'
  @Prop chooseLabel: string = 'Choose options'
  @Prop searchLabel: string = 'Search options'
  @Prop clearSearchLabel: string = 'Clear search'
  @Prop doneLabel: string = 'Done'
  @Prop @Watch('availabilityChanged') isDisabled: boolean = false
  @Prop @Watch('availabilityChanged') readOnly: boolean = false
  @Prop fieldVariant: LumenFieldVariant = LumenFieldVariant.Outline
  @Prop labelPlacement: LumenLabelPlacement = LumenLabelPlacement.Top
  /** Draws the field as a `LumenFieldSet` cell: the set owns the frame and the label moves inside. */
  @Prop inFieldSet: boolean = false
  selectionLabel: (count: number) => string = (count: number) => `${count} selected`
  removeLabel: (label: string) => string = (label: string) => `Remove ${label}`
  onQueryChange: (value: string) => void = (_value: string) => {}
  onValuesChange: (values: string[]) => void = (_values: string[]) => {}
  onRetry?: () => void
  @State private open: boolean = false
  @State private focused: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private availabilityChanged(): void {
    if (!lumenFormEditable(this.isDisabled, this.readOnly)) this.open = false
  }

  private labelInside(): boolean {
    return lumenFieldLabelInside(this.label, this.labelPlacement, this.inFieldSet)
  }

  private selectedValues(): string[] {
    return Array.from(new Set(this.values))
  }

  private selectedLabel(value: string): string {
    return this.options.find(option => option.value === value)?.label ?? value
  }

  private canRemove(value: string): boolean {
    return lumenFormEditable(this.isDisabled, this.readOnly) &&
      !(this.options.find(option => option.value === value)?.disabled ?? false)
  }

  private choose(option: LumenFormOption, checked: boolean): void {
    if (this.loading || this.resultsErrorMessage.length > 0 ||
      !lumenFormSelection('', option.value, this.options, this.isDisabled, this.readOnly)) return
    if (this.values.includes(option.value) !== checked) this.onValuesChange(lumenMultiSelection(this.values, option.value, checked))
  }

  @Builder
  selectionContent() {
    Column({ space: LumenSpacing.md }) {
      LumenSearchField({ value: this.query, label: this.searchLabel, clearLabel: this.clearSearchLabel,
        isDisabled: this.isDisabled, readOnly: this.readOnly, focusOnAppear: true,
        onValueChange: (query: string) => { if (lumenFormEditable(this.isDisabled, this.readOnly)) this.onQueryChange(query) } })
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
          Column({ space: LumenSpacing.sm }) {
            ForEach(lumenFormOptions(this.options), (option: LumenFormOption) => {
              LumenCheckbox({ checked: this.values.includes(option.value), label: option.label,
                description: option.description ?? '',
                isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly) || (option.disabled ?? false),
                onCheckedChange: (checked: boolean) => this.choose(option, checked) })
            }, (option: LumenFormOption) => option.value)
          }
          .width('100%')
        }
        .width('100%')
        .constraintSize({ maxHeight: 280 })
      }
      LumenButton({ label: this.doneLabel, onPress: () => { this.open = false } })
    }
    .padding(LumenSpacing.lg)
    .width('100%')
    .backgroundColor(this.lumenTheme.colors.surface)
  }

  build() {
    LumenFieldGroup({ label: this.label, description: this.description, errorMessage: this.errorMessage,
      labelPlacement: this.labelPlacement, labelVisible: !this.labelInside(), inFieldSet: this.inFieldSet,
      controlFocused: this.focused }) {
      LumenFieldTrigger({ value: this.selectedValues().length === 0 ? this.chooseLabel : this.selectionLabel(this.selectedValues().length),
        showsPlaceholder: this.selectedValues().length === 0, label: this.label, context: this.label,
        fieldVariant: this.fieldVariant, labelInside: this.labelInside(), inFieldSet: this.inFieldSet,
        invalid: this.errorMessage.length > 0, isDisabled: !lumenFormEditable(this.isDisabled, this.readOnly),
        onPress: () => { if (lumenFormEditable(this.isDisabled, this.readOnly)) this.open = true },
        onFocusChange: (focused: boolean) => { this.focused = focused } })
        .bindSheet(this.open, this.selectionContent, { height: SheetSize.FIT_CONTENT, showClose: true,
          onDisappear: () => { this.open = false } })
      Flex({ wrap: FlexWrap.Wrap }) {
        ForEach(this.selectedValues(), (value: string) => {
          Button({ type: ButtonType.Normal, stateEffect: true }) {
            Row({ space: LumenSpacing.xs }) {
              Text(this.selectedLabel(value))
                .fontFamily(this.lumenTheme.fontFamily)
                .fontSize(LumenTypography.smSize)
                .fontColor(this.lumenTheme.colors.ink)
              LumenIcon({ name: LumenIconName.X, iconSize: 16 })
            }
            .padding({ left: LumenSpacing.md, right: LumenSpacing.md, top: LumenSpacing.sm, bottom: LumenSpacing.sm })
          }
          .constraintSize({ minHeight: 44 })
          .margin({ right: LumenSpacing.xs, bottom: LumenSpacing.xs })
          .borderRadius(LumenRadius.full)
          .backgroundColor(this.lumenTheme.colors.surfaceMuted)
          .enabled(this.canRemove(value))
          .opacity(this.canRemove(value) ? 1 : lumenDisabledOpacity)
          .accessibilityText(this.removeLabel(this.selectedLabel(value)))
          .onClick(() => {
            if (this.canRemove(value)) this.onValuesChange(lumenMultiSelection(this.values, value, false))
          })
        }, (value: string) => value)
      }
      .padding({ left: this.inFieldSet ? LumenSpacing.md : 0, right: this.inFieldSet ? LumenSpacing.sm : 0 })
    }
  }
}
