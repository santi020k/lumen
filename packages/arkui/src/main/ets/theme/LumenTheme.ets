import { LumenNamedTheme } from './NamedThemes.generated'
import { mediaquery } from '@kit.ArkUI'
import { LumenFontDefinition, LumenFontFamily } from '../fonts/FontCatalog.generated'
import { lumenFontResource } from '../fonts/FontResources.generated'
import { lumenRegisteredFontFamily } from '../fonts/Fonts'
import { LumenColorPalette, LumenColors } from '../tokens/Tokens.generated'
import {
  LumenColorSchemePreference,
  LumenThemeValues,
  lumenThemeValues,
  resolveLumenIsDark
} from './ThemeValues'

/**
 * Publishes Lumen's semantic palette to every Lumen component in the application. Follows the
 * system color mode unless `colorScheme` forces light or dark. Render one `LumenTheme` at the
 * application root: the palette is application-wide, so a second instance replaces the first.
 * `lightColors` and `darkColors` are read once, when the component appears.
 */
@Component
export struct LumenTheme {
  @Prop @Watch('onColorSchemeChange') colorScheme: LumenColorSchemePreference =
    LumenColorSchemePreference.System
  @Prop fillsParent: boolean = true
  @Prop @Watch('onFontFamilyChange') fontFamily: string = LumenFontFamily.Inter
  @Prop @Watch('onFontFamilyChange') headingFamily: string = ''
  onFontRegistrationError: (family: LumenFontFamily) => void = (_family: LumenFontFamily) => {
  }
  /** Optional preset palette and body family, read once when this component appears. */
  namedTheme?: LumenNamedTheme
  lightColors: LumenColorPalette = LumenColors.light
  darkColors: LumenColorPalette = LumenColors.dark
  private systemIsDark: boolean = false
  private schemeListener?: mediaquery.MediaQueryListener
  private resolvedFontFamily: string = LumenFontFamily.System
  private resolvedHeadingFamily: string = LumenFontFamily.System
  private registeredFontFamilies: LumenFontFamily[] = []
  private hasAppeared: boolean = false

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  aboutToAppear(): void {
    this.hasAppeared = true
    this.applyFont()
    const listener = this.getUIContext().getMediaQuery().matchMediaSync('(dark-mode: true)')

    this.schemeListener = listener
    this.systemIsDark = listener.matches
    listener.on('change', (result: mediaquery.MediaQueryResult) => {
      this.systemIsDark = result.matches
      this.applyTheme()
    })
    this.applyTheme()
  }

  aboutToDisappear(): void {
    this.schemeListener?.off('change')
    this.hasAppeared = false
  }

  onColorSchemeChange(_propertyName: string): void {
    this.applyTheme()
  }

  onFontFamilyChange(_propertyName: string): void {
    if (!this.hasAppeared) return

    this.applyFont()
    this.applyTheme()
  }

  private applyFont(): void {
    const family = this.namedTheme?.fontFamily ?? this.fontFamily
    this.resolvedFontFamily = this.registerFamily(family)
    this.resolvedHeadingFamily = this.headingFamily === family
      ? this.resolvedFontFamily : this.registerFamily(this.headingFamily)
  }

  private registerFamily(family: string): string {
    return lumenRegisteredFontFamily(
      family,
      (definition: LumenFontDefinition) => {
        if (this.registeredFontFamilies.includes(definition.family)) return

        const source = lumenFontResource(definition.family)

        if (source === undefined) throw new Error('Missing bundled Lumen font resource')

        this.getUIContext().getFont().registerFont({
          familyName: definition.family,
          familySrc: source
        })
        this.registeredFontFamilies.push(definition.family)
      },
      (family: LumenFontFamily) => {
        console.warn(`[LumenTheme] Could not register bundled font ${family}; using the system font.`)
        this.onFontRegistrationError(family)
      }
    )
  }

  private applyTheme(): void {
    AppStorage.setOrCreate<LumenThemeValues>('lumenTheme', lumenThemeValues(
      resolveLumenIsDark(this.colorScheme, this.systemIsDark),
      this.namedTheme?.light ?? this.lightColors,
      this.namedTheme?.dark ?? this.darkColors,
      this.resolvedFontFamily,
      this.resolvedHeadingFamily
    ))
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      this.content()
    }
    .constraintSize({
      minWidth: this.fillsParent ? '100%' : 0,
      minHeight: this.fillsParent ? '100%' : 0
    })
  }
}
