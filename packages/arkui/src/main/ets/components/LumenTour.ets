import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonIntent } from './Styles'
import { LumenTourStep, LumenTourTarget, LumenTourLayout, LumenTourRect, LumenTourDirection, lumenTourStep, lumenTourMove, lumenTourLayout, lumenTourTarget } from './Overlays'

export class LumenTourLabels {
  close: string = 'Close tour'
  previous: string = 'Previous'
  next: string = 'Next'
  finish: string = 'Finish'
  invalid: string = 'This tour step is unavailable'
  formatPosition: (index: number, count: number) => string = (index: number, count: number): string => `${index} of ${count}`
}
class LumenTourState {
  label: string = ''
  steps: LumenTourStep[] = []
  targets: LumenTourTarget[] = []
  index: number = 0
  isDisabled: boolean = false
  labels: LumenTourLabels = new LumenTourLabels()
}

@CustomDialog
struct LumenTourContent {
  controller: CustomDialogController
  @Link state: LumenTourState
  @State viewportWidth: number = 0
  @State viewportHeight: number = 0
  @State viewportX: number = 0
  @State viewportY: number = 0
  onClose: () => void = () => {}
  onPrevious: () => void = () => {}
  onNext: () => void = () => {}
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  private layout(): LumenTourLayout {
    const step = lumenTourStep(this.state.steps, this.state.index)
    const measured = step === undefined ? undefined : lumenTourTarget(this.state.targets, step.targetId)
    const target: LumenTourRect | undefined = measured === undefined ? undefined : {
      x: measured.x - this.viewportX, y: measured.y - this.viewportY, width: measured.width, height: measured.height
    }
    return lumenTourLayout(target, this.viewportWidth, this.viewportHeight) ?? { panel: { x: 0, y: 0, width: 0, height: 0 } }
  }
  private highlight(): LumenTourRect { return this.layout().highlight ?? { x: 0, y: 0, width: 0, height: 0 } }
  private locked(): boolean {
    const step = lumenTourStep(this.state.steps, this.state.index)
    return this.state.isDisabled || step === undefined || step.disabled === true
  }
  @Builder maskPanel(x: number, y: number, width: number, height: number) {
    Rect().width(Math.max(0, width)).height(Math.max(0, height)).position({ x, y }).fill(Color.Black).opacity(0.4)
      .accessibilityLevel('no').hitTestBehavior(HitTestMode.None)
  }
  build() {
    Stack({ alignContent: Alignment.TopStart }) {
      if (this.layout().highlight !== undefined) {
        this.maskPanel(0, 0, this.viewportWidth, this.highlight().y)
        this.maskPanel(0, this.highlight().y, this.highlight().x, this.highlight().height)
        this.maskPanel(this.highlight().x + this.highlight().width, this.highlight().y,
          this.viewportWidth - this.highlight().x - this.highlight().width, this.highlight().height)
        this.maskPanel(0, this.highlight().y + this.highlight().height, this.viewportWidth,
          this.viewportHeight - this.highlight().y - this.highlight().height)
        Rect().width(this.highlight().width).height(this.highlight().height)
          .position({ x: this.highlight().x, y: this.highlight().y }).fill(Color.Transparent)
          .stroke(this.lumenTheme.colors.brand).strokeWidth(2).accessibilityLevel('no').hitTestBehavior(HitTestMode.None)
      } else { this.maskPanel(0, 0, this.viewportWidth, this.viewportHeight) }
      if (this.viewportWidth >= 48 && this.viewportHeight >= 48) {
        Column({ space: LumenSpacing.sm }) {
          Row({ space: LumenSpacing.xs }) {
            Text(this.state.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize)
              .fontColor(this.lumenTheme.colors.inkMuted).layoutWeight(1)
            LumenButton({ label: this.state.labels.close, intent: LumenButtonIntent.Quiet, onPress: this.onClose }).defaultFocus(true)
          }.width('100%')
          Scroll() {
            Column({ space: LumenSpacing.sm }) {
              Text(lumenTourStep(this.state.steps, this.state.index)?.title ?? this.state.labels.invalid)
                .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.mdSize)
                .fontWeight(LumenTypography.semiboldWeight).fontColor(this.lumenTheme.colors.ink)
              Text(lumenTourStep(this.state.steps, this.state.index)?.content ?? '')
                .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.inkSoft)
              if (lumenTourStep(this.state.steps, this.state.index) !== undefined) {
                Text(this.state.labels.formatPosition(this.state.index + 1, this.state.steps.length))
                  .fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkMuted)
              }
              Flex({ wrap: FlexWrap.Wrap }) {
                LumenButton({ label: this.state.labels.previous, intent: LumenButtonIntent.Quiet,
                  isDisabled: this.locked() || lumenTourMove(this.state.steps, this.state.index, LumenTourDirection.Previous) === undefined,
                  onPress: this.onPrevious })
                LumenButton({ label: lumenTourMove(this.state.steps, this.state.index, LumenTourDirection.Next) === undefined ? this.state.labels.finish : this.state.labels.next,
                  isDisabled: this.locked(), onPress: this.onNext })
              }
            }.width('100%').alignItems(HorizontalAlign.Start)
          }.width('100%').layoutWeight(1)
        }
        .padding(LumenSpacing.md).alignItems(HorizontalAlign.Start)
        .width(this.layout().panel.width).height(this.layout().panel.height)
        .position({ x: this.layout().panel.x, y: this.layout().panel.y })
        .backgroundColor(this.lumenTheme.colors.surface).borderRadius(LumenRadius.lg)
      }
    }
    .width('100%').height('100%')
    .onAreaChange((_old: Area, area: Area) => {
      const width = Number(area.width); const height = Number(area.height)
      const x = Number(area.globalPosition.x); const y = Number(area.globalPosition.y)
      if (Number.isFinite(width) && width > 0) this.viewportWidth = width
      if (Number.isFinite(height) && height > 0) this.viewportHeight = height
      if (Number.isFinite(x)) this.viewportX = x
      if (Number.isFinite(y)) this.viewportY = y
    })
  }
}

/** Modal guided steps; targets use host-measured window coordinates (Area.globalPosition), in vp. */
@Component
export struct LumenTour {
  @Require @Prop @Watch('sync') label: string = ''
  @Prop @Watch('sync') open: boolean = false
  @Prop @Watch('sync') steps: LumenTourStep[] = []
  @Prop @Watch('sync') targets: LumenTourTarget[] = []
  @Prop @Watch('sync') index: number = 0
  @Prop @Watch('sync') isDisabled: boolean = false
  @Prop @Watch('sync') labels: LumenTourLabels = new LumenTourLabels()
  onOpenChange: (open: boolean) => void = (_open: boolean) => {}
  onIndexChange: (index: number) => void = (_index: number) => {}
  onFinish: () => void = () => {}
  @State state: LumenTourState = new LumenTourState()
  private mounted: boolean = false
  private shown: boolean = false
  private controller: CustomDialogController = new CustomDialogController({
    builder: LumenTourContent({ state: $state, onClose: () => this.onOpenChange(false),
      onPrevious: () => this.move(LumenTourDirection.Previous), onNext: () => this.move(LumenTourDirection.Next) }),
    customStyle: true, isModal: true, autoCancel: false, width: '100%', height: '100%',
    alignment: DialogAlignment.TopStart, maskColor: Color.Transparent,
    onWillDismiss: (_action: DismissDialogAction) => this.onOpenChange(false)
  })
  private move(direction: LumenTourDirection): void {
    const step = lumenTourStep(this.steps, this.index)
    if (!this.open || this.isDisabled || step === undefined || step.disabled === true) return
    const next = lumenTourMove(this.steps, this.index, direction)
    if (next !== undefined) this.onIndexChange(next)
    else if (direction === LumenTourDirection.Next) { this.onFinish(); this.onOpenChange(false) }
  }
  private sync(): void {
    const state = new LumenTourState()
    state.label = this.label; state.steps = this.steps; state.targets = this.targets
    state.index = this.index; state.isDisabled = this.isDisabled; state.labels = this.labels
    this.state = state
    const show = this.mounted && this.open && this.label.trim().length > 0
    if (show && !this.shown) { this.shown = true; this.controller.open() }
    else if (!show && this.shown) { this.shown = false; this.controller.close() }
  }
  aboutToDisappear(): void { this.mounted = false; this.shown = false; this.controller.close() }
  build() {
    Blank().width(0).height(0).onAppear(() => { this.mounted = true; this.sync() })
  }
}
