import {
  LumenBadge,
  LumenBadgeTone,
  LumenButton,
  LumenButtonIntent,
  LumenCard,
  LumenIcon,
  LumenIconName,
  LumenRadioGroup,
  LumenRadioOption,
  LumenText,
  LumenTextTone,
  LumenTextVariant,
  LumenToggle
} from '@santi020k/lumen-arkui'
import { snapshotSha256, sourceRevision, workingTreeDirty } from '../BuildEvidence'
import { StudioSection } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'
import { PlaygroundLinks } from './PlaygroundLinks'
import { PlaygroundRoutes } from './PlaygroundState'

/** Language, motion, shortcuts, links to Appearance and Verification, and the build evidence. */
@Component
export struct SettingsPage {
  @StorageLink('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageLink('lumenPlaygroundReducedMotion') reducedMotion: boolean = true
  @StorageLink('lumenPlaygroundFavorites') favorites: string = ''
  @StorageLink('lumenPlaygroundRecentItems') recentItems: string = ''
  @Consume('lumenPlaygroundStack') stack: NavPathStack

  private debugBuild: boolean = this.getUIContext().getHostContext()?.applicationInfo.debug ?? false

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private languageOptions(): LumenRadioOption[] {
    const copy = this.copy()
    return [{ value: 'system', label: copy.languageSystem }, { value: 'en', label: copy.languageEnglish },
      { value: 'es', label: copy.languageSpanish }, { value: 'zh', label: copy.languageChinese }]
  }

  @Builder
  link(title: string, summary: string, icon: LumenIconName, route: string) {
    LumenCard({ fillsWidth: true, onPress: () => { this.stack.pushPathByName(route, '') } }) {
      Row({ space: 12 }) {
        LumenIcon({ name: icon, iconSize: 22 })
        Column({ space: 2 }) {
          LumenText({ text: title, variant: LumenTextVariant.Label })
          LumenText({ text: summary, variant: LumenTextVariant.Caption, tone: LumenTextTone.Muted })
        }
        .layoutWeight(1)
        .alignItems(HorizontalAlign.Start)
        LumenIcon({ name: LumenIconName.ChevronRight, iconSize: 18, tone: LumenTextTone.Muted })
      }
      .width('100%')
    }
  }

  build() {
    Column({ space: 16 }) {
      // A radio group keeps all four language names readable at large text sizes, unlike a segmented control.
      StudioSection({ title: this.copy().languageLabel }) {
        LumenRadioGroup({
          label: this.copy().languageLabel,
          value: this.languagePreference,
          options: this.languageOptions(),
          onValueChange: (value: string) => { this.languagePreference = value }
        })
      }
      StudioSection({ title: this.copy().motionTitle, subtitle: this.copy().motionSettingNote }) {
        LumenToggle({
          value: this.reducedMotion,
          label: this.copy().reduceMotion,
          onValueChange: (value: boolean) => { this.reducedMotion = value }
        })
      }
      this.link(this.copy().appearanceTitle, this.copy().appearanceSummary, LumenIconName.Palette,
        PlaygroundRoutes.appearance)
      LumenButton({
        label: this.copy().clearShortcuts,
        intent: LumenButtonIntent.Secondary,
        isDisabled: this.favorites.length === 0 && this.recentItems.length === 0,
        onPress: () => {
          this.favorites = ''
          this.recentItems = ''
        }
      })
      PlaygroundLinks()
      if (this.debugBuild) {
        this.link(this.copy().verificationTitle, this.copy().verificationSummary, LumenIconName.Check,
          PlaygroundRoutes.verification)
        StudioSection({ title: this.copy().buildTitle }) {
          LumenBadge({ label: this.copy().pilot, tone: LumenBadgeTone.Warning })
          LumenText({ text: fillCopy(this.copy().source, sourceRevision), variant: LumenTextVariant.Caption })
          LumenText({
            text: workingTreeDirty ? this.copy().dirty : this.copy().clean,
            variant: LumenTextVariant.Caption
          })
          LumenText({ text: fillCopy(this.copy().snapshot, snapshotSha256), variant: LumenTextVariant.Caption })
        }
      }
    }
    .width('100%')
  }
}
