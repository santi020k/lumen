import { curves } from '@kit.ArkUI'
import { lumenExpandableAccessibilityLevel, lumenExpandableMotion } from './ExpandableMotion'

export function lumenExpandableAnimation(reducedMotion: boolean): AnimateParam {
  const motion = lumenExpandableMotion(reducedMotion)
  const easing = motion.easing
  return {
    duration: motion.duration,
    curve: curves.cubicBezierCurve(easing.x1, easing.y1, easing.x2, easing.y2)
  }
}

/**
 * Keep the clipping frame mounted and let ArkUI animate the child's insertion or removal
 * together with the layout. A reversal has no pending removal callback that could hide it.
 */
@Component
export struct LumenExpandableContent {
  @Prop @Watch('syncExpanded') expanded: boolean = false
  @StorageProp('lumenReducedMotion') @Watch('syncExpanded') reducedMotion: boolean = true
  @State private shown: boolean = false
  @Builder emptyContent() {}
  @BuilderParam content: () => void = this.emptyContent

  aboutToAppear(): void {
    this.shown = this.expanded
  }

  syncExpanded(): void {
    this.getUIContext().animateTo(lumenExpandableAnimation(this.reducedMotion), () => {
      this.shown = this.expanded
    })
  }

  build() {
    Column() {
      if (this.shown) {
        Column() { this.content() }
          .width('100%')
          .alignItems(HorizontalAlign.Start)
          .transition(this.reducedMotion ? TransitionEffect.IDENTITY : TransitionEffect.OPACITY)
      }
    }
    .width('100%')
    .alignItems(HorizontalAlign.Start)
    .clip(true)
    .enabled(this.expanded)
    .hitTestBehavior(this.expanded ? HitTestMode.Default : HitTestMode.None)
    .accessibilityLevel(lumenExpandableAccessibilityLevel(this.expanded))
  }
}
