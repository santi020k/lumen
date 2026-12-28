import { i18n } from '@kit.LocalizationKit'
import {
  LumenColorSchemePreference,
  LumenFontFamily,
  LumenNamedThemes,
  LumenTheme,
  LumenThemeValues,
  lumenThemeValues
} from '@santi020k/lumen-arkui'
import { HomePage } from '../playground/HomePage'
import { PlaygroundDestination } from '../playground/PlaygroundDestination'
import { configurePlaygroundResources } from '../playground/PlaygroundCopy'
import { configureCatalogLabels, PlaygroundKeys } from '../playground/PlaygroundState'

// Language and shortcuts survive restarts. Theme and motion start fresh so device checks begin from defaults.
PersistentStorage.persistProp<string>('lumenPlaygroundLanguage', 'system')
PersistentStorage.persistProp<string>('lumenPlaygroundFavorites', '')
PersistentStorage.persistProp<string>('lumenPlaygroundRecentItems', '')

const schemeFor = (value: string): LumenColorSchemePreference =>
  value === 'dark' ? LumenColorSchemePreference.Dark
    : value === 'light' ? LumenColorSchemePreference.Light : LumenColorSchemePreference.System

@Entry
@Component
struct Index {
  @StorageProp('lumenPlaygroundTheme') themeName: string = 'default'
  @StorageProp('lumenPlaygroundScheme') scheme: string = 'system'
  @StorageProp('lumenPlaygroundFont') fontFamily: string = LumenFontFamily.Inter
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Provide('lumenPlaygroundStack') stack: NavPathStack = new NavPathStack()

  aboutToAppear(): void {
    const manager = this.getUIContext().getHostContext()?.resourceManager
    configurePlaygroundResources(manager)
    configureCatalogLabels(manager)
    let systemLanguage = 'en'

    try {
      systemLanguage = i18n.System.getSystemLanguage()
    } catch (error) {
      console.warn('Lumen ArkUI playground could not read the system language; using English.')
    }
    AppStorage.setOrCreate<string>(PlaygroundKeys.systemLanguage, systemLanguage)
  }

  @Builder
  destination(name: string, param: Object) {
    PlaygroundDestination({ route: name, param: typeof param === 'string' ? param as string : '' })
  }

  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      // LumenTheme only publishes the palette, so it can sit beside the app instead of wrapping it. Switching
      // themes mounts the other root (namedTheme is read once) without resetting navigation or page state.
      if (this.themeName === 'dots') {
        LumenTheme({ colorScheme: schemeFor(this.scheme), namedTheme: LumenNamedThemes.Dots, fillsParent: false })
      } else {
        LumenTheme({ colorScheme: schemeFor(this.scheme), fontFamily: this.fontFamily, fillsParent: false })
      }
      Navigation(this.stack) {
        HomePage()
      }
      .mode(NavigationMode.Stack)
      .hideTitleBar(true)
      .hideToolBar(true)
      .navDestination(this.destination)
      .backgroundColor(this.lumenTheme.colors.canvas)
      .width('100%')
      .height('100%')
    }
    .width('100%')
    .height('100%')
    .backgroundColor(this.lumenTheme.colors.canvas)
  }
}
