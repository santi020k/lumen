import {
  LumenBadge,
  LumenBadgeTone,
  LumenFontFamily,
  LumenFormOption,
  LumenPicker,
  LumenSegmentedControl,
  LumenSkeleton,
  LumenSkeletonPattern,
  LumenText,
  LumenTextTone,
  LumenTextVariant,
  LumenThemeValues,
  LumenToggle,
  lumenThemeValues
} from '@santi020k/lumen-arkui'
import { StudioSection } from './PlaygroundChrome'
import { PlaygroundCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'

/**
 * Theme, color scheme and font choices write to AppStorage; Index mounts the matching LumenTheme without
 * remounting the navigation stack, so the user stays on this page while the whole app restyles.
 */
@Component
export struct AppearanceStudio {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageLink('lumenPlaygroundTheme') themeName: string = 'default'
  @StorageLink('lumenPlaygroundScheme') scheme: string = 'system'
  @StorageLink('lumenPlaygroundFont') fontFamily: string = LumenFontFamily.Inter
  @StorageLink('lumenPlaygroundReducedMotion') reducedMotion: boolean = true
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private themeOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'default', label: copy.themeDefault }, { value: 'dots', label: copy.themeDots }]
  }

  private schemeOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'system', label: copy.schemeSystem }, { value: 'light', label: copy.schemeLight },
      { value: 'dark', label: copy.schemeDark }]
  }

  private fontOptions(): LumenFormOption[] {
    return [
      { value: LumenFontFamily.Inter, label: 'Inter' },
      { value: LumenFontFamily.Manrope, label: 'Manrope' },
      { value: LumenFontFamily.BricolageGrotesque, label: 'Bricolage Grotesque' },
      { value: LumenFontFamily.Montserrat, label: 'Montserrat' },
      { value: LumenFontFamily.Geist, label: 'Geist' },
      // LumenFontFamily.System is the empty string, which a picker can't select.
      { value: 'system', label: this.copy().fontSystem }
    ]
  }

  private swatches(): string[] {
    const colors = this.lumenTheme.colors
    return [colors.brandSolid, colors.accent, colors.success, colors.warning, colors.danger, colors.ink]
  }

  build() {
    Column({ space: 16 }) {
      StudioSection({ title: this.copy().themeLabel }) {
        LumenSegmentedControl({
          label: this.copy().themeLabel,
          value: this.themeName,
          options: this.themeOptions(),
          onValueChange: (value: string) => { this.themeName = value === 'dots' ? 'dots' : 'default' }
        })
        LumenSegmentedControl({
          label: this.copy().schemeLabel,
          value: this.scheme,
          options: this.schemeOptions(),
          onValueChange: (value: string) => { this.scheme = value }
        })
        LumenPicker({
          label: this.copy().fontLabel,
          value: this.themeName === 'dots' ? LumenFontFamily.Geist : (this.fontFamily || 'system'),
          options: this.fontOptions(),
          isDisabled: this.themeName === 'dots',
          description: this.themeName === 'dots' ? this.copy().fontDotsNote : '',
          onValueChange: (value: string) => { this.fontFamily = value === 'system' ? LumenFontFamily.System : value }
        })
      }
      StudioSection({ title: this.copy().previewTitle }) {
        Row({ space: 8 }) {
          ForEach(this.swatches(), (color: string) => {
            Circle({ width: 28, height: 28 })
              .fill(color)
              .stroke(this.lumenTheme.colors.line)
              .strokeWidth(1)
              .accessibilityLevel('no')
          }, (color: string, index: number) => `${index}-${color}`)
        }
        LumenText({ text: this.copy().previewBody })
        Flex({ wrap: FlexWrap.Wrap }) {
          Column() { LumenBadge({ label: this.copy().stateSuccess, tone: LumenBadgeTone.Success }) }
            .margin({ right: 8, bottom: 8 })
          Column() { LumenBadge({ label: this.copy().statePending, tone: LumenBadgeTone.Warning }) }
            .margin({ right: 8, bottom: 8 })
          Column() { LumenBadge({ label: this.copy().stateError, tone: LumenBadgeTone.Danger }) }
            .margin({ bottom: 8 })
        }
        LumenText({ text: this.copy().loadingDefault, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
        LumenSkeleton({ blockWidth: 160, blockHeight: 16, label: this.copy().loadingDefault })
        LumenText({ text: this.copy().loadingSolid, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
        LumenSkeleton({
          blockWidth: 160,
          blockHeight: 16,
          pattern: LumenSkeletonPattern.Solid,
          label: this.copy().loadingSolid
        })
      }
      StudioSection({ title: this.copy().accessibilityTitle }) {
        LumenBadge({
          label: this.reducedMotion ? this.copy().motionOff : this.copy().motionOn,
          tone: this.reducedMotion ? LumenBadgeTone.Neutral : LumenBadgeTone.Success
        })
        LumenToggle({
          value: this.reducedMotion,
          label: this.copy().reduceMotion,
          onValueChange: (value: boolean) => { this.reducedMotion = value }
        })
        LumenText({ text: this.copy().largeTextNote })
        LumenText({ text: this.copy().contrastNote, tone: LumenTextTone.Warning })
      }
    }
    .width('100%')
  }
}
