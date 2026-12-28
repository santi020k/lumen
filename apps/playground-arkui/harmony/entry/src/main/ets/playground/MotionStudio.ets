import { curves } from '@kit.ArkUI'
import {
  LumenButton,
  LumenCard,
  LumenCardVariant,
  LumenDotShape,
  LumenDotStatus,
  LumenDotStatusPattern,
  LumenDotStatusState,
  LumenFormOption,
  LumenMotion,
  LumenMotionIntensity,
  LumenSegmentedControl,
  LumenText,
  LumenTextTone,
  LumenTextVariant,
  LumenToggle,
  lumenMotionIntensityDuration,
  lumenMotionIntensityValues
} from '@santi020k/lumen-arkui'
import { StudioSection } from './PlaygroundChrome'
import { PlaygroundCopy, fillCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'

const intensityFor = (value: string): LumenMotionIntensity =>
  value === 'calm' ? 'calm' : value === 'expressive' ? 'expressive' : 'standard'

/** Replays a token-timed entrance and remounts the dot demos; reduced motion skips straight to the end state. */
@Component
export struct MotionStudio {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @StorageLink('lumenPlaygroundReducedMotion') reducedMotion: boolean = true
  @State intensity: string = 'standard'
  @State entered: boolean = true
  @State replayCount: number = 0
  private timer: number = -1

  aboutToDisappear(): void {
    if (this.timer >= 0) clearTimeout(this.timer)
  }

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private intensityOptions(): LumenFormOption[] {
    const copy = this.copy()
    return [{ value: 'calm', label: copy.intensityCalm }, { value: 'standard', label: copy.intensityStandard },
      { value: 'expressive', label: copy.intensityExpressive }]
  }

  private duration(): number {
    return lumenMotionIntensityDuration(LumenMotion.entranceDurationMillis, intensityFor(this.intensity))
  }

  private curve(): ICurve {
    if (this.intensity === 'expressive') {
      const spring = lumenMotionIntensityValues(intensityFor(this.intensity)).moveSpring
      return curves.interpolatingSpring(0, 1, spring.stiffness, spring.damping)
    }
    const easing = LumenMotion.emphasizedEasing
    return curves.cubicBezierCurve(easing.x1, easing.y1, easing.x2, easing.y2)
  }

  private replay(): void {
    this.replayCount += 1
    if (this.timer >= 0) clearTimeout(this.timer)
    if (this.reducedMotion) {
      this.entered = true
      return
    }
    this.entered = false
    // One frame at the start state lets the entrance animate from it.
    this.timer = setTimeout(() => {
      this.timer = -1
      this.getUIContext().animateTo({ duration: this.duration(), curve: this.curve() }, () => {
        this.entered = true
      })
    }, 32)
  }

  build() {
    Column({ space: 16 }) {
      LumenText({ text: this.copy().motionIntro, tone: LumenTextTone.Muted })
      LumenToggle({
        value: this.reducedMotion,
        label: this.copy().reduceMotion,
        onValueChange: (value: boolean) => {
          this.reducedMotion = value
          this.entered = true
        }
      })
      StudioSection({
        title: this.copy().entranceTitle,
        subtitle: this.reducedMotion ? this.copy().reducedNote : fillCopy(this.copy().duration, this.duration())
      }) {
        LumenSegmentedControl({
          label: this.copy().intensityLabel,
          value: this.intensity,
          options: this.intensityOptions(),
          onValueChange: (value: string) => { this.intensity = value }
        })
        Column() {
          LumenCard({ fillsWidth: true, variant: LumenCardVariant.Accent }) {
            Column({ space: 4 }) {
              LumenText({ text: this.copy().entranceCard, variant: LumenTextVariant.Title })
              LumenText({ text: this.copy().entranceBody, tone: LumenTextTone.Soft })
            }
            .alignItems(HorizontalAlign.Start)
          }
        }
        .width('100%')
        .opacity(this.entered ? 1 : 0)
        .translate({ y: this.entered ? 0 : 24 })
        .scale({ x: this.entered ? 1 : 0.96, y: this.entered ? 1 : 0.96 })
        LumenButton({ label: this.copy().replay, onPress: () => { this.replay() } })
      }
      StudioSection({ title: this.copy().dotMotionTitle }) {
        // Keying on the replay count remounts both demos so they start over.
        ForEach([this.replayCount], (count: number) => {
          Row({ space: 24 }) {
            LumenDotShape({
              text: this.copy().releaseMark,
              label: this.copy().releaseMark,
              shapeSize: 72,
              reducedMotion: this.reducedMotion
            })
            LumenDotStatus({
              status: LumenDotStatusState.Pending,
              pattern: LumenDotStatusPattern.Scan,
              label: this.copy().statePending,
              reducedMotion: this.reducedMotion
            })
          }
          .width('100%')
          .justifyContent(FlexAlign.Center)
        }, (count: number) => `${count}`)
        LumenButton({ label: this.copy().replay, onPress: () => { this.replay() } })
      }
    }
    .width('100%')
  }
}
