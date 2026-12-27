import {
  LumenCard,
  LumenEmptyState,
  LumenIcon,
  LumenIconName,
  LumenSearchField,
  LumenSurfacePadding,
  LumenText,
  LumenTextTone,
  LumenTextVariant,
  LumenToggleButton
} from '@santi020k/lumen-arkui'
import { ArkUICatalog } from '../examples/ArkUICatalog'
import { openComponent } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import { CatalogEntry, catalogLabel, filterCatalog, splitIds, toggleId } from './PlaygroundState'

/** A star toggle shared by catalog rows and the component page. */
@Component
export struct FavoriteToggle {
  @Prop componentId: string = ''
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageLink('lumenPlaygroundFavorites') favorites: string = ''

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  build() {
    LumenToggleButton({
      label: fillCopy(splitIds(this.favorites).includes(this.componentId) ? this.copy().removeFavorite
        : this.copy().addFavorite, catalogLabel(this.componentId)),
      pressed: splitIds(this.favorites).includes(this.componentId),
      iconName: LumenIconName.Star,
      iconOnly: true,
      onPressedChange: (_pressed: boolean) => { this.favorites = toggleId(this.favorites, this.componentId) }
    })
  }
}

/** Searchable list of every generated ArkUI example. */
@Component
export struct CatalogPage {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @Consume('lumenPlaygroundStack') stack: NavPathStack
  @State query: string = ''

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  build() {
    Column({ space: 12 }) {
      LumenSearchField({
        value: this.query,
        label: this.copy().searchLabel,
        placeholder: this.copy().searchPlaceholder,
        clearLabel: this.copy().clearSearch,
        onValueChange: (value: string) => { this.query = value },
        onSubmit: (value: string) => { this.query = value }
      })
      LumenText({
        text: fillCopy(this.copy().catalogCount, filterCatalog(this.query).length),
        variant: LumenTextVariant.Caption,
        tone: LumenTextTone.Muted
      })
      if (filterCatalog(this.query).length === 0) {
        LumenEmptyState({ title: this.copy().noResultsTitle, description: this.copy().noResultsBody })
      }
      ForEach(filterCatalog(this.query), (entry: CatalogEntry) => {
        Row({ space: 8 }) {
          Column() {
            LumenCard({
              fillsWidth: true,
              inset: LumenSurfacePadding.Md,
              onPress: () => { openComponent(this.stack, entry.id) }
            }) {
              Row() {
                LumenText({ text: entry.label })
                Blank()
                LumenIcon({ name: LumenIconName.ChevronRight, iconSize: 18, tone: LumenTextTone.Muted })
              }
              .width('100%')
            }
          }
          .layoutWeight(1)
          FavoriteToggle({ componentId: entry.id })
        }
        .width('100%')
      }, (entry: CatalogEntry) => entry.id)
    }
    .width('100%')
  }
}

/** One generated example, opened at the chosen component; its own picker can switch examples. */
@Component
export struct ComponentPage {
  @Prop componentId: string = 'button'
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  build() {
    Column({ space: 16 }) {
      Row({ space: 8 }) {
        Column() {
          LumenText({ text: this.copy().componentHint, tone: LumenTextTone.Muted })
        }
        .layoutWeight(1)
        .alignItems(HorizontalAlign.Start)
        FavoriteToggle({ componentId: this.componentId })
      }
      .width('100%')
      ArkUICatalog({ selected: this.componentId })
    }
    .width('100%')
  }
}
