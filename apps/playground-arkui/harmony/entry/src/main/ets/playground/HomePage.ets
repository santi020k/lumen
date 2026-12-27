import {
  LumenBadge,
  LumenBadgeTone,
  LumenButton,
  LumenButtonIntent,
  LumenCard,
  LumenChip,
  LumenDotDensity,
  LumenDotField,
  LumenDotShape,
  LumenDotStatus,
  LumenDotStatusPattern,
  LumenDotTone,
  LumenGauge,
  LumenIcon,
  LumenIconButton,
  LumenIconName,
  LumenImage,
  LumenSectionHeader,
  LumenText,
  LumenTextTone,
  LumenTextVariant,
  LumenThemeValues,
  lumenThemeValues
} from '@santi020k/lumen-arkui'
import { categoryTitle } from './CatalogPages'
import { openComponent } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import {
  PlaygroundRoutes,
  allCategory,
  catalogEntries,
  catalogLabel,
  categoryEntries,
  newIn72,
  splitIds,
  visibleCategoryIds
} from './PlaygroundState'

const categoryIcon = (id: string): LumenIconName => {
  if (id === 'foundations') return LumenIconName.Shapes
  if (id === 'actions') return LumenIconName.MousePointerClick
  if (id === 'forms') return LumenIconName.TextCursorInput
  if (id === 'feedback') return LumenIconName.Bell
  if (id === 'data') return LumenIconName.ChartColumn
  if (id === 'ai') return LumenIconName.Bot
  if (id === 'navigation') return LumenIconName.Compass
  return LumenIconName.Blocks
}

interface StudioLink {
  route: string
  icon: LumenIconName
}

const studios: StudioLink[] = [
  { route: PlaygroundRoutes.dots, icon: LumenIconName.Sparkles },
  { route: PlaygroundRoutes.motion, icon: LumenIconName.Play },
  { route: PlaygroundRoutes.photos, icon: LumenIconName.Image },
  { route: PlaygroundRoutes.data, icon: LumenIconName.Gauge },
  { route: PlaygroundRoutes.appearance, icon: LumenIconName.Palette }
]

/** The Navigation root: hero, Studios, the editor, categories, New in 7.2, shortcuts and the catalog. */
@Component
export struct HomePage {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageProp('lumenPlaygroundReducedMotion') reducedMotion: boolean = true
  @StorageProp('lumenPlaygroundFavorites') favorites: string = ''
  @StorageProp('lumenPlaygroundRecentItems') recentItems: string = ''
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Consume('lumenPlaygroundStack') stack: NavPathStack

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private studioTitle(route: string): string {
    const copy = this.copy()
    if (route === PlaygroundRoutes.dots) return copy.dotsTitle
    if (route === PlaygroundRoutes.motion) return copy.motionTitle
    if (route === PlaygroundRoutes.photos) return copy.photosTitle
    if (route === PlaygroundRoutes.data) return copy.dataTitle
    return copy.appearanceTitle
  }

  private studioSummary(route: string): string {
    const copy = this.copy()
    if (route === PlaygroundRoutes.dots) return copy.dotsSummary
    if (route === PlaygroundRoutes.motion) return copy.motionSummary
    if (route === PlaygroundRoutes.photos) return copy.photosSummary
    if (route === PlaygroundRoutes.data) return copy.dataSummary
    return copy.appearanceSummary
  }

  private newSummary(id: string): string {
    const copy = this.copy()
    if (id === 'floating-badge') return copy.newFloatingBadge
    if (id === 'steps') return copy.newSteps
    return copy.newChangeSummary
  }

  @Builder
  hero() {
    LumenDotField({
      density: LumenDotDensity.Medium,
      tone: LumenDotTone.Accent,
      calm: true,
      reducedMotion: this.reducedMotion
    }) {
      Column({ space: 8 }) {
        LumenBadge({ label: this.copy().releaseMark, tone: LumenBadgeTone.Accent })
        Text(this.copy().appName)
          .fontFamily(this.lumenTheme.headingFamily)
          .fontColor(this.lumenTheme.colors.ink)
          .fontWeight(FontWeight.Bold)
          .letterSpacing(-1.5)
          .maxLines(1)
          .minFontSize(40)
          .maxFontSize(64)
          .fontSize(64)
        LumenText({ text: this.copy().heroSubtitle, tone: LumenTextTone.Soft })
        LumenText({
          text: this.reducedMotion ? this.copy().heroHintStill : this.copy().heroHintMotion,
          variant: LumenTextVariant.Caption,
          tone: LumenTextTone.Muted
        })
      }
      .alignItems(HorizontalAlign.Start)
      .padding({ left: 24, right: 24, top: 32, bottom: 32 })
    }
  }

  // Previews are live but not interactive: the whole card is the button.
  @Builder
  preview(route: string) {
    if (route === PlaygroundRoutes.dots) {
      LumenDotStatus({ pattern: LumenDotStatusPattern.Orbit, label: this.copy().statusSaving, reducedMotion: this.reducedMotion })
    } else if (route === PlaygroundRoutes.motion) {
      LumenDotShape({
        text: this.copy().releaseMark,
        label: this.copy().releaseMark,
        shapeSize: 56,
        interactive: false,
        reducedMotion: this.reducedMotion
      })
    } else if (route === PlaygroundRoutes.photos) {
      Column() {
        LumenImage({ source: $rawfile('lumen-sample-after.svg'), decorative: true, imageAspectRatio: 16 / 9 })
      }
      .width(120)
    } else if (route === PlaygroundRoutes.data) {
      LumenGauge({ label: this.copy().gaugeLabel, value: 64, max: 100, segments: 10, diameter: 72, valueLabel: '64%' })
    } else {
      Row({ space: 6 }) {
        ForEach([this.lumenTheme.colors.brandSolid, this.lumenTheme.colors.accent, this.lumenTheme.colors.success,
          this.lumenTheme.colors.warning], (color: string) => {
          Circle({ width: 22, height: 22 }).fill(color).accessibilityLevel('no')
        }, (color: string, index: number) => `${index}-${color}`)
      }
    }
  }

  @Builder
  studioCard(studio: StudioLink) {
    LumenCard({ fillsWidth: true, onPress: () => { this.stack.pushPathByName(studio.route, '') } }) {
      Column({ space: 6 }) {
        Row() {
          this.preview(studio.route)
        }
        .width('100%')
        .height(88)
        .justifyContent(FlexAlign.Center)
        Row({ space: 6 }) {
          LumenIcon({ name: studio.icon, iconSize: 16, tone: LumenTextTone.Muted })
          LumenText({ text: this.studioTitle(studio.route), variant: LumenTextVariant.Label })
        }
        LumenText({ text: this.studioSummary(studio.route), variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
      }
      .width('100%')
      .alignItems(HorizontalAlign.Start)
    }
  }

  @Builder
  shortcutChips(ids: string[]) {
    Flex({ wrap: FlexWrap.Wrap }) {
      ForEach(ids, (id: string) => {
        Column() {
          LumenChip({ label: catalogLabel(id), onPress: () => { openComponent(this.stack, id) } })
        }
        .margin({ right: 8, bottom: 8 })
      }, (id: string) => id)
    }
  }

  build() {
    Scroll() {
      Column({ space: 28 }) {
        Row({ space: 4 }) {
          Column() {
            LumenText({ text: this.copy().heroKicker, variant: LumenTextVariant.Label, tone: LumenTextTone.Soft })
          }
          .layoutWeight(1)
          .alignItems(HorizontalAlign.Start)
          LumenIconButton({
            name: LumenIconName.Search,
            label: this.copy().openSearch,
            onPress: () => { this.stack.pushPathByName(PlaygroundRoutes.catalog, '') }
          })
          LumenIconButton({
            name: LumenIconName.Settings,
            label: this.copy().openSettings,
            onPress: () => { this.stack.pushPathByName(PlaygroundRoutes.settings, '') }
          })
        }
        .width('100%')

        this.hero()

        Column({ space: 12 }) {
          LumenSectionHeader({ title: this.copy().studiosTitle, subtitle: this.copy().studiosSubtitle })
          GridRow({
            columns: { xs: 2, sm: 2, md: 3 },
            gutter: { x: 12, y: 12 },
            breakpoints: { value: ['520vp', '840vp'] }
          }) {
            ForEach(studios, (studio: StudioLink, index: number) => {
              GridCol({ span: { xs: index === 0 ? 2 : 1, sm: index === 0 ? 2 : 1, md: 1 } }) {
                this.studioCard(studio)
              }
            }, (studio: StudioLink) => studio.route)
          }
          LumenCard({ fillsWidth: true, onPress: () => { openComponent(this.stack, 'button') } }) {
            Row({ space: 12 }) {
              LumenIcon({ name: LumenIconName.SlidersHorizontal, iconSize: 20, tone: LumenTextTone.Muted })
              Column({ space: 2 }) {
                LumenText({ text: this.copy().customizeTitle, variant: LumenTextVariant.Label })
                LumenText({ text: this.copy().customizeOpen, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
              }
              .layoutWeight(1)
              .alignItems(HorizontalAlign.Start)
              LumenIcon({ name: LumenIconName.ChevronRight, iconSize: 18, tone: LumenTextTone.Muted })
            }
            .width('100%')
          }
        }
        .width('100%')

        Column({ space: 12 }) {
          LumenSectionHeader({ title: this.copy().categoriesTitle, subtitle: this.copy().categoriesSubtitle })
          GridRow({
            columns: { xs: 2, sm: 2, md: 4 },
            gutter: { x: 12, y: 12 },
            breakpoints: { value: ['520vp', '840vp'] }
          }) {
            ForEach(visibleCategoryIds().filter((id: string) => id !== allCategory), (id: string) => {
              GridCol({ span: 1 }) {
                LumenCard({ fillsWidth: true, onPress: () => { this.stack.pushPathByName(PlaygroundRoutes.catalog, id) } }) {
                  Column({ space: 6 }) {
                    LumenIcon({ name: categoryIcon(id), iconSize: 20, tone: LumenTextTone.Muted })
                    LumenText({ text: categoryTitle(this.copy(), id), variant: LumenTextVariant.Label })
                    LumenText({
                      text: fillCopy(this.copy().catalogCount, categoryEntries(id).length),
                      variant: LumenTextVariant.Caption,
                      tone: LumenTextTone.Muted
                    })
                  }
                  .width('100%')
                  .alignItems(HorizontalAlign.Start)
                }
              }
            }, (id: string) => id)
          }
        }
        .width('100%')

        Column({ space: 12 }) {
          LumenSectionHeader({ title: this.copy().newTitle, subtitle: this.copy().newSubtitle })
          ForEach(newIn72, (id: string) => {
            LumenCard({ fillsWidth: true, onPress: () => { openComponent(this.stack, id) } }) {
              Row({ space: 12 }) {
                LumenIcon({ name: LumenIconName.Sparkles, iconSize: 20, tone: LumenTextTone.Muted })
                Column({ space: 2 }) {
                  LumenText({ text: catalogLabel(id), variant: LumenTextVariant.Label })
                  LumenText({ text: this.newSummary(id), variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
                }
                .layoutWeight(1)
                .alignItems(HorizontalAlign.Start)
                LumenIcon({ name: LumenIconName.ChevronRight, iconSize: 18, tone: LumenTextTone.Muted })
              }
              .width('100%')
            }
          }, (id: string) => id)
        }
        .width('100%')

        Column({ space: 12 }) {
          LumenSectionHeader({ title: this.copy().shortcutsTitle })
          if (splitIds(this.favorites).length === 0 && splitIds(this.recentItems).length === 0) {
            LumenText({ text: this.copy().shortcutsEmpty, tone: LumenTextTone.Muted })
          }
          if (splitIds(this.favorites).length > 0) {
            LumenText({ text: this.copy().favoritesTitle, variant: LumenTextVariant.Label })
            this.shortcutChips(splitIds(this.favorites))
          }
          if (splitIds(this.recentItems).length > 0) {
            LumenText({ text: this.copy().recentTitle, variant: LumenTextVariant.Label })
            this.shortcutChips(splitIds(this.recentItems))
          }
          LumenButton({
            label: `${this.copy().browseAll} · ${fillCopy(this.copy().catalogCount, catalogEntries.length)}`,
            intent: LumenButtonIntent.Secondary,
            onPress: () => { this.stack.pushPathByName(PlaygroundRoutes.catalog, '') }
          })
        }
        .width('100%')
        .alignItems(HorizontalAlign.Start)

      }
      .width('100%')
      .constraintSize({ maxWidth: 960 })
      .padding({ left: 20, right: 20, top: 12, bottom: 40 })
    }
    .width('100%')
    .height('100%')
    .align(Alignment.Top)
  }
}
