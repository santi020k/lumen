import {
  LumenButton,
  LumenButtonIntent,
  LumenCard,
  LumenDotDensity,
  LumenDotField,
  LumenDotShape,
  LumenDotStatus,
  LumenDotStatusPattern,
  LumenDotStatusSize,
  LumenDotStatusState,
  LumenDotSurface,
  LumenDotSurfaceStatus,
  LumenDotTone,
  LumenFormOption,
  LumenSegmentedControl,
  LumenText,
  LumenTextVariant,
  LumenToggle
} from '@santi020k/lumen-arkui'
import { StudioSection } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'

const heartPath: string = 'M12 21L3 12a5.5 5.5 0 0 1 9 -7a5.5 5.5 0 0 1 9 7Z'

const densityFor = (value: string): LumenDotDensity =>
  value === 'low' ? LumenDotDensity.Low : value === 'high' ? LumenDotDensity.High : LumenDotDensity.Medium

const toneFor = (value: string): LumenDotTone =>
  value === 'accent' ? LumenDotTone.Accent : value === 'neutral' ? LumenDotTone.Neutral : LumenDotTone.Brand

const patternFor = (value: string): LumenDotStatusPattern =>
  value === 'orbit' ? LumenDotStatusPattern.Orbit : value === 'scan' ? LumenDotStatusPattern.Scan : LumenDotStatusPattern.Ripple

const statusFor = (value: string): LumenDotStatusState =>
  value === 'success' ? LumenDotStatusState.Success : value === 'error' ? LumenDotStatusState.Error : LumenDotStatusState.Pending

const surfaceFor = (value: string): LumenDotSurfaceStatus =>
  value === 'success' ? LumenDotSurfaceStatus.Ready : value === 'error' ? LumenDotSurfaceStatus.Error : LumenDotSurfaceStatus.Pending

/** Density, tone, pattern, state and shape controls for the four dot components. */
@Component
export struct DotsStudio {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageLink('lumenPlaygroundReducedMotion') reducedMotion: boolean = true
  @State density: string = 'medium'
  @State tone: string = 'brand'
  @State calm: boolean = true
  @State pattern: string = 'ripple'
  @State status: string = 'pending'
  @State shape: string = 'number'
  @State people: number = 12
  @State surface: string = 'pending'

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private densityOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'low', label: copy.densityLow }, { value: 'medium', label: copy.densityMedium },
      { value: 'high', label: copy.densityHigh }]
  }

  private toneOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'brand', label: copy.toneBrand }, { value: 'accent', label: copy.toneAccent },
      { value: 'neutral', label: copy.toneNeutral }]
  }

  private patternOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'ripple', label: copy.patternRipple }, { value: 'orbit', label: copy.patternOrbit },
      { value: 'scan', label: copy.patternScan }]
  }

  private stateOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'pending', label: copy.statePending }, { value: 'success', label: copy.stateSuccess },
      { value: 'error', label: copy.stateError }]
  }

  private shapeOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'number', label: copy.shapeNumber }, { value: 'heart', label: copy.shapeHeart }]
  }

  private statusLabel(): string {
    const copy = this.copy()
    return this.status === 'success' ? copy.statusSaved : this.status === 'error' ? copy.statusFailed : copy.statusSaving
  }

  private surfaceLabel(): string {
    const copy = this.copy()
    return this.surface === 'success' ? copy.surfaceReady : this.surface === 'error' ? copy.surfaceError
      : copy.surfacePending
  }

  build() {
    Column({ space: 16 }) {
      LumenToggle({
        value: this.reducedMotion,
        label: this.copy().reduceMotion,
        onValueChange: (value: boolean) => { this.reducedMotion = value }
      })
      StudioSection({ title: this.copy().fieldTitle }) {
        LumenDotField({
          density: densityFor(this.density),
          tone: toneFor(this.tone),
          calm: this.calm,
          reducedMotion: this.reducedMotion
        }) {
          Column() {
            LumenText({ text: this.copy().fieldContent, variant: LumenTextVariant.Title })
          }
          .padding(24)
        }
        LumenSegmentedControl({
          label: this.copy().densityLabel,
          value: this.density,
          options: this.densityOptions(),
          onValueChange: (value: string) => { this.density = value }
        })
        LumenSegmentedControl({
          label: this.copy().toneLabel,
          value: this.tone,
          options: this.toneOptions(),
          onValueChange: (value: string) => { this.tone = value }
        })
        LumenToggle({
          value: this.calm,
          label: this.copy().calmLabel,
          onValueChange: (value: boolean) => { this.calm = value }
        })
      }
      StudioSection({ title: this.copy().statusTitle }) {
        Row() {
          LumenDotStatus({
            status: statusFor(this.status),
            label: this.statusLabel(),
            pattern: patternFor(this.pattern),
            statusSize: LumenDotStatusSize.Lg,
            reducedMotion: this.reducedMotion
          })
        }
        .width('100%')
        .justifyContent(FlexAlign.Center)
        LumenSegmentedControl({
          label: this.copy().patternLabel,
          value: this.pattern,
          options: this.patternOptions(),
          onValueChange: (value: string) => { this.pattern = value }
        })
        LumenSegmentedControl({
          label: this.copy().stateLabel,
          value: this.status,
          options: this.stateOptions(),
          onValueChange: (value: string) => { this.status = value }
        })
      }
      StudioSection({ title: this.copy().shapeTitle }) {
        Row() {
          if (this.shape === 'heart') {
            LumenDotShape({
              path: heartPath,
              label: this.copy().shapeFavorite,
              shapeSize: 96,
              tone: toneFor(this.tone),
              reducedMotion: this.reducedMotion
            })
          } else {
            LumenDotShape({
              text: `${this.people}`,
              label: fillCopy(this.copy().shapePeople, this.people),
              shapeSize: 96,
              tone: toneFor(this.tone),
              reducedMotion: this.reducedMotion
            })
          }
        }
        .width('100%')
        .justifyContent(FlexAlign.Center)
        LumenSegmentedControl({
          label: this.copy().shapeTitle,
          value: this.shape,
          options: this.shapeOptions(),
          onValueChange: (value: string) => { this.shape = value }
        })
        LumenButton({
          label: this.copy().addOne,
          intent: LumenButtonIntent.Secondary,
          isDisabled: this.shape === 'heart',
          onPress: () => { this.people = this.people >= 99 ? 1 : this.people + 1 }
        })
      }
      StudioSection({ title: this.copy().surfaceTitle }) {
        LumenDotSurface({
          status: surfaceFor(this.surface),
          label: this.surfaceLabel(),
          tone: toneFor(this.tone),
          reducedMotion: this.reducedMotion
        }) {
          LumenCard({ fillsWidth: true }) {
            LumenText({ text: this.copy().surfaceCard })
          }
        }
        LumenSegmentedControl({
          label: this.copy().stateLabel,
          value: this.surface,
          options: this.stateOptions(),
          onValueChange: (value: string) => { this.surface = value }
        })
      }
    }
    .width('100%')
  }
}
