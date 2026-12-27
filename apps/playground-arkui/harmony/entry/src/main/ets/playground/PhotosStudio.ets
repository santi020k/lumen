import {
  LumenAlert,
  LumenButton,
  LumenButtonIntent,
  LumenFormOption,
  LumenImageComparison,
  LumenImageComparisonMode,
  LumenImageFit,
  LumenPicker,
  LumenSegmentedControl,
  LumenText,
  LumenTextTone
} from '@santi020k/lumen-arkui'
import { StudioSection, openComponent } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'

const modeFor = (value: string): LumenImageComparisonMode =>
  value === 'before' ? LumenImageComparisonMode.Before
    : value === 'after' ? LumenImageComparisonMode.After
      : value === 'side' ? LumenImageComparisonMode.SideBySide : LumenImageComparisonMode.Reveal

const ratioFor = (value: string): number => value === 'square' ? 1 : value === 'classic' ? 4 / 3 : 16 / 9

/**
 * Before-and-after comparison with view, fit and ratio controls. Photo adjustment editing exists only in
 * the SwiftUI and Compose adapters, so this page says so instead of imitating it.
 */
@Component
export struct PhotosStudio {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @Consume('lumenPlaygroundStack') stack: NavPathStack
  @State fraction: number = 0.5
  @State mode: string = 'reveal'
  @State fit: string = 'cover'
  @State ratio: string = 'wide'

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private modeOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'reveal', label: copy.modeReveal }, { value: 'before', label: copy.modeBefore },
      { value: 'after', label: copy.modeAfter }, { value: 'side', label: copy.modeSide }]
  }

  private fitOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'cover', label: copy.fitCover }, { value: 'contain', label: copy.fitContain }]
  }

  private ratioOptions(): LumenFormOption[] {
    return [{ value: 'wide', label: '16:9' }, { value: 'classic', label: '4:3' }, { value: 'square', label: '1:1' }]
  }

  build() {
    Column({ space: 16 }) {
      StudioSection({ title: this.copy().comparisonLabel, subtitle: this.copy().photosIntro }) {
        LumenImageComparison({
          before: $rawfile('lumen-sample.svg'),
          after: $rawfile('lumen-sample-after.svg'),
          label: this.copy().comparisonLabel,
          beforeLabel: this.copy().original,
          afterLabel: this.copy().edited,
          loadingLabel: this.copy().loadingImage,
          errorLabel: this.copy().imageUnavailable,
          value: this.fraction,
          mode: modeFor(this.mode),
          fit: this.fit === 'contain' ? LumenImageFit.Contain : LumenImageFit.Cover,
          imageAspectRatio: ratioFor(this.ratio),
          onValueChange: (value: number) => { this.fraction = value }
        })
        LumenText({ text: fillCopy(this.copy().split, Math.round(this.fraction * 100)), tone: LumenTextTone.Muted })
        LumenPicker({
          label: this.copy().modeLabel,
          value: this.mode,
          options: this.modeOptions(),
          onValueChange: (value: string) => { this.mode = value }
        })
        LumenSegmentedControl({
          label: this.copy().fitLabel,
          value: this.fit,
          options: this.fitOptions(),
          onValueChange: (value: string) => { this.fit = value }
        })
        LumenSegmentedControl({
          label: this.copy().ratioLabel,
          value: this.ratio,
          options: this.ratioOptions(),
          onValueChange: (value: string) => { this.ratio = value }
        })
        LumenButton({
          label: this.copy().resetSplit,
          intent: LumenButtonIntent.Secondary,
          isDisabled: this.fraction === 0.5,
          onPress: () => { this.fraction = 0.5 }
        })
      }
      LumenAlert({ title: this.copy().photosTitle, description: this.copy().photosEditingNote })
      LumenButton({
        label: this.copy().moreMedia,
        intent: LumenButtonIntent.Quiet,
        onPress: () => { openComponent(this.stack, 'media-viewport') }
      })
    }
    .width('100%')
  }
}
