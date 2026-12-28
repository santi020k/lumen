import {
  LumenCard,
  LumenChip,
  LumenEmptyState,
  LumenIcon,
  LumenIconName,
  LumenSearchField,
  LumenSectionHeader,
  LumenSurfacePadding,
  LumenText,
  LumenTextTone,
  LumenTextVariant,
  LumenToggleButton
} from '@santi020k/lumen-arkui'
import { ArkUICatalog } from '../examples/ArkUICatalog'
import { ButtonEditor, customizableComponents } from './ComponentEditor'
import { ExampleSource } from './ExampleSource'
import { openComponent } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import {
  CatalogEntry,
  allCategory,
  catalogLabel,
  filterCatalog,
  localizedCatalogLabel,
  splitIds,
  toggleId,
  visibleCategoryIds
} from './PlaygroundState'

/** The localized name of a catalog category id. */
export const categoryTitle = (copy: PlaygroundCopy, id: string): string => {
  if (id === 'foundations') return copy.categoryFoundations
  if (id === 'actions') return copy.categoryActions
  if (id === 'forms') return copy.categoryForms
  if (id === 'feedback') return copy.categoryFeedback
  if (id === 'data') return copy.categoryData
  if (id === 'ai') return copy.categoryAi
  if (id === 'navigation') return copy.categoryNavigation
  if (id === 'other') return copy.categoryOther
  return copy.categoryAll
}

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

/** Searchable, category-filtered list of every generated ArkUI example. */
@Component
export struct CatalogPage {
  /** Category to open with; Home's category cards pass one through the route parameter. */
  @Prop initialCategory: string = ''
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @Consume('lumenPlaygroundStack') stack: NavPathStack
  @State query: string = ''
  @State category: string = allCategory

  aboutToAppear(): void {
    if (visibleCategoryIds().includes(this.initialCategory)) this.category = this.initialCategory
  }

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
      // Chips wrap instead of scrolling sideways, so every category stays reachable at large text sizes.
      Flex({ wrap: FlexWrap.Wrap }) {
        ForEach(visibleCategoryIds(), (id: string) => {
          Column() {
            LumenChip({
              label: categoryTitle(this.copy(), id),
              selected: this.category === id,
              onPress: () => { this.category = id }
            })
          }
          .margin({ right: 8, bottom: 8 })
        }, (id: string) => id)
      }
      .width('100%')
      LumenText({
        text: fillCopy(this.copy().catalogCount, filterCatalog(this.query, this.category).length),
        variant: LumenTextVariant.Caption,
        tone: LumenTextTone.Muted
      })
      if (filterCatalog(this.query, this.category).length === 0) {
        LumenEmptyState({ title: this.copy().noResultsTitle, description: this.copy().noResultsBody })
      }
      ForEach(filterCatalog(this.query, this.category), (entry: CatalogEntry) => {
        Row({ space: 8 }) {
          Column() {
            LumenCard({
              fillsWidth: true,
              inset: LumenSurfacePadding.Md,
              onPress: () => { openComponent(this.stack, entry.id) }
            }) {
              Row({ space: 8 }) {
                Column() {
                  LumenText({
                    text: localizedCatalogLabel(entry.label,
                      resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
                  })
                }
                .layoutWeight(1)
                .alignItems(HorizontalAlign.Start)
                if (customizableComponents.includes(entry.id)) {
                  LumenIcon({ name: LumenIconName.SlidersHorizontal, iconSize: 16, tone: LumenTextTone.Muted })
                }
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

/**
 * Keep the example, its source and the favorite toggle bound to the same component.
 */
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
      if (this.componentId === 'button') {
        ButtonEditor()
        LumenSectionHeader({ title: this.copy().exampleTitle })
      }
      ArkUICatalog({ selected: this.componentId })
      ExampleSource({ componentId: this.componentId })
    }
    .width('100%')
  }
}
