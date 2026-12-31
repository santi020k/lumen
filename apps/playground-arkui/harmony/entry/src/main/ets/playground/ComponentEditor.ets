import { pasteboard } from '@kit.BasicServicesKit'
import {
  LumenButton,
  LumenButtonIntent,
  LumenControlSize,
  LumenFormOption,
  LumenPicker,
  LumenSegmentedControl,
  LumenText,
  LumenTextField,
  LumenTextTone,
  LumenTextVariant,
  LumenThemeValues,
  LumenToggle,
  lumenThemeValues
} from '@santi020k/lumen-arkui'
import { StudioSection } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'

/** Component ids that have an interactive editor on their component page. */
export const customizableComponents: string[] = ['button']

/** The label starts in English because it is part of the copied example source, not app chrome. */
const defaultButtonLabel: string = 'Save changes'

const intentMember = (value: string): string => {
  if (value === 'secondary') return 'Secondary'
  if (value === 'quiet') return 'Quiet'
  if (value === 'success') return 'Success'
  if (value === 'danger') return 'Danger'
  return 'Primary'
}

const intentFor = (value: string): LumenButtonIntent => {
  if (value === 'secondary') return LumenButtonIntent.Secondary
  if (value === 'quiet') return LumenButtonIntent.Quiet
  if (value === 'success') return LumenButtonIntent.Success
  if (value === 'danger') return LumenButtonIntent.Danger
  return LumenButtonIntent.Primary
}

const sizeMember = (value: string): string => value === 'sm' ? 'Sm' : value === 'lg' ? 'Lg' : 'Md'

const sizeFor = (value: string): LumenControlSize =>
  value === 'sm' ? LumenControlSize.Sm : value === 'lg' ? LumenControlSize.Lg : LumenControlSize.Md

/** Builds a complete ArkTS component that reproduces the chosen button. Defaults are left out. */
export const buttonExampleSource = (label: string, intent: string, size: string, disabled: boolean,
  loading: boolean): string => {
  const imports: string[] = ['LumenButton']
  const props: string[] = [`label: ${JSON.stringify(label)}`]

  if (intent !== 'primary') {
    imports.push('LumenButtonIntent')
    props.push(`intent: LumenButtonIntent.${intentMember(intent)}`)
  }
  if (size !== 'md') {
    imports.push('LumenControlSize')
    props.push(`controlSize: LumenControlSize.${sizeMember(size)}`)
  }
  if (disabled) props.push('isDisabled: true')
  if (loading) props.push('loading: true')
  props.push('onPress: () => {\n        // Handle the press.\n      }')

  return `import { ${imports.join(', ')} } from '@santi020k/lumen-arkui'\n\n` +
    '@Component\n' +
    'export struct LumenButtonDemo {\n' +
    '  build() {\n' +
    '    LumenButton({\n' +
    props.map((prop: string) => `      ${prop}`).join(',\n') + '\n' +
    '    })\n' +
    '  }\n' +
    '}\n'
}

/** A read-only, selectable code block with a copy button. */
@Component
export struct CodeBlock {
  @Prop @Watch('resetStatus') code: string = ''
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @State status: string = ''

  /** A copy status describes the previous code, so it clears when the code changes. */
  resetStatus(): void {
    this.status = ''
  }

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private announce(message: string): void {
    this.status = message
    try {
      this.getUIContext().getPromptAction().showToast({ message: message, duration: 2000 })
    } catch (error) {
      // The inline status below still reports the result.
    }
  }

  private copyCode(): void {
    const success = this.copy().codeCopied
    const failure = this.copy().codeCopyFailed

    try {
      const data = pasteboard.createData(pasteboard.MIMETYPE_TEXT_PLAIN, this.code)

      pasteboard.getSystemPasteboard().setData(data)
        .then(() => { this.announce(success) })
        .catch(() => { this.announce(failure) })
    } catch (error) {
      this.announce(failure)
    }
  }

  build() {
    Column({ space: 12 }) {
      Scroll() {
        Text(this.code)
          .fontFamily('monospace')
          .fontSize(13)
          .lineHeight(20)
          .fontColor(this.lumenTheme.colors.ink)
          .copyOption(CopyOptions.LocalDevice)
          .padding(14)
      }
      .scrollable(ScrollDirection.Horizontal)
      .scrollBar(BarState.Off)
      .width('100%')
      .align(Alignment.TopStart)
      .backgroundColor(this.lumenTheme.colors.surfaceMuted)
      .borderColor(this.lumenTheme.colors.line)
      .borderWidth(1)
      .borderRadius(12)
      .accessibilityText(this.copy().codeTitle)
      Row({ space: 12 }) {
        LumenButton({
          label: this.copy().copyCode,
          intent: LumenButtonIntent.Secondary,
          onPress: () => { this.copyCode() }
        })
        if (this.status.length > 0) {
          Column() {
            LumenText({ text: this.status, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
          }
          .layoutWeight(1)
          .alignItems(HorizontalAlign.Start)
        }
      }
      .width('100%')
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
  }
}

/** Live Button props with a preview and the matching ArkTS source. */
@Component
export struct ButtonEditor {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @State label: string = defaultButtonLabel
  @State intent: string = 'primary'
  @State size: string = 'md'
  @State disabled: boolean = false
  @State loading: boolean = false
  @State presses: number = 0

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private intentOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [
      { value: 'primary', label: copy.intentPrimary },
      { value: 'secondary', label: copy.intentSecondary },
      { value: 'quiet', label: copy.intentQuiet },
      { value: 'success', label: copy.intentSuccess },
      { value: 'danger', label: copy.intentDanger }
    ]
  }

  private sizeOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'sm', label: copy.sizeSmall }, { value: 'md', label: copy.sizeMedium },
      { value: 'lg', label: copy.sizeLarge }]
  }

  /** An empty label would leave the button without an accessible name, so fall back to the default. */
  private effectiveLabel(): string {
    return this.label.trim().length > 0 ? this.label : defaultButtonLabel
  }

  build() {
    Column({ space: 16 }) {
      StudioSection({ title: this.copy().customizeTitle, subtitle: this.copy().customizeSubtitle }) {
        Column({ space: 8 }) {
          Row() {
            LumenButton({
              label: this.effectiveLabel(),
              intent: intentFor(this.intent),
              controlSize: sizeFor(this.size),
              isDisabled: this.disabled,
              loading: this.loading,
              onPress: () => { this.presses += 1 }
            })
          }
          .width('100%')
          .constraintSize({ minHeight: 72 })
          .justifyContent(FlexAlign.Center)
          LumenText({
            text: fillCopy(this.copy().pressCount, this.presses),
            variant: LumenTextVariant.Caption,
            tone: LumenTextTone.Muted
          })
        }
        .width('100%')
        .alignItems(HorizontalAlign.Center)
        LumenTextField({
          value: this.label,
          label: this.copy().customLabel,
          placeholder: defaultButtonLabel,
          onValueChange: (value: string) => { this.label = value }
        })
        LumenPicker({
          label: this.copy().intentLabel,
          value: this.intent,
          options: this.intentOptions(),
          onValueChange: (value: string) => { this.intent = value }
        })
        LumenSegmentedControl({
          label: this.copy().sizeLabel,
          value: this.size,
          options: this.sizeOptions(),
          onValueChange: (value: string) => { this.size = value }
        })
        LumenToggle({
          value: this.disabled,
          label: this.copy().disabledToggle,
          onValueChange: (value: boolean) => { this.disabled = value }
        })
        LumenToggle({
          value: this.loading,
          label: this.copy().loadingToggle,
          onValueChange: (value: boolean) => { this.loading = value }
        })
      }
      StudioSection({ title: this.copy().codeTitle, subtitle: this.copy().codeSubtitle }) {
        CodeBlock({
          code: buttonExampleSource(this.effectiveLabel(), this.intent, this.size, this.disabled, this.loading)
        })
      }
    }
    .width('100%')
  }
}
