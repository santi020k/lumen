import {
  LumenIconButton,
  LumenIconName,
  LumenText,
  LumenTextVariant,
  LumenThemeValues,
  lumenThemeValues
} from '@santi020k/lumen-arkui'
import { AppearanceStudio } from './AppearanceStudio'
import { CatalogPage, ComponentPage } from './CatalogPages'
import { DataStudio } from './DataStudio'
import { DotsStudio } from './DotsStudio'
import { MotionStudio } from './MotionStudio'
import { PhotosStudio } from './PhotosStudio'
import { PlaygroundCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import { PlaygroundRoutes, catalogLabel } from './PlaygroundState'
import { SettingsPage } from './SettingsPage'
import { VerificationPage } from './VerificationPage'

/** Every pushed page: a Lumen header with a back button over a scrolling, width-capped body. */
@Component
export struct PlaygroundDestination {
  route: string = ''
  param: string = ''
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Consume('lumenPlaygroundStack') stack: NavPathStack

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private title(): string {
    const copy = this.copy()
    if (this.route === PlaygroundRoutes.dots) return copy.dotsTitle
    if (this.route === PlaygroundRoutes.motion) return copy.motionTitle
    if (this.route === PlaygroundRoutes.photos) return copy.photosTitle
    if (this.route === PlaygroundRoutes.data) return copy.dataTitle
    if (this.route === PlaygroundRoutes.appearance) return copy.appearanceTitle
    if (this.route === PlaygroundRoutes.catalog) return copy.catalogTitle
    if (this.route === PlaygroundRoutes.component) return catalogLabel(this.param)
    if (this.route === PlaygroundRoutes.settings) return copy.settingsTitle
    return copy.verificationTitle
  }

  @Builder
  body() {
    if (this.route === PlaygroundRoutes.dots) {
      DotsStudio()
    } else if (this.route === PlaygroundRoutes.motion) {
      MotionStudio()
    } else if (this.route === PlaygroundRoutes.photos) {
      PhotosStudio()
    } else if (this.route === PlaygroundRoutes.data) {
      DataStudio()
    } else if (this.route === PlaygroundRoutes.appearance) {
      AppearanceStudio()
    } else if (this.route === PlaygroundRoutes.catalog) {
      CatalogPage({ initialCategory: this.param })
    } else if (this.route === PlaygroundRoutes.component) {
      ComponentPage({ componentId: this.param })
    } else if (this.route === PlaygroundRoutes.settings) {
      SettingsPage()
    } else {
      VerificationPage()
    }
  }

  build() {
    NavDestination() {
      Column() {
        Row({ space: 8 }) {
          LumenIconButton({
            name: LumenIconName.ArrowLeft,
            label: this.copy().back,
            onPress: () => { this.stack.pop() }
          })
          Column() {
            LumenText({ text: this.title(), variant: LumenTextVariant.Title })
          }
          .layoutWeight(1)
          .alignItems(HorizontalAlign.Start)
        }
        .width('100%')
        .constraintSize({ maxWidth: 760 })
        .padding({ left: 12, right: 16, top: 8, bottom: 8 })
        Scroll() {
          Column() {
            this.body()
          }
          .width('100%')
          .constraintSize({ maxWidth: 760 })
          .padding({ left: 20, right: 20, top: 8, bottom: 40 })
        }
        .width('100%')
        .layoutWeight(1)
        .align(Alignment.Top)
      }
      .width('100%')
      .height('100%')
    }
    .hideTitleBar(true)
    .backgroundColor(this.lumenTheme.colors.canvas)
  }
}
