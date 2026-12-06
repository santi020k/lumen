import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing } from '../tokens/Tokens.generated'
import { LumenButton } from './LumenButton'
import { LumenButtonGroup } from './LumenButtonGroup'
import { LumenText } from './LumenText'
import { LumenMediaViewportValue, LumenMediaViewportLabels, LumenMediaViewportAction, normalizeLumenMediaViewport, applyLumenMediaViewportAction, panLumenMediaViewport, lumenMediaViewportEqual, lumenMediaRatio } from './Media'
import { LumenButtonIntent, LumenTextVariant } from './Styles'

/** Controlled native pan/pinch with the same bounded actions exposed as ordinary buttons. */
@Component
export struct LumenMediaViewport {
  @Require @Prop label: string = ''
  @Require @Prop value: LumenMediaViewportValue = { x: 0, y: 0, zoom: 1 }
  @Prop maxZoom: number = 4
  @Prop imageAspectRatio: number = 16 / 9
  @Prop isDisabled: boolean = false
  @Prop labels: LumenMediaViewportLabels = { zoomIn: 'Zoom in', zoomOut: 'Zoom out', left: 'Pan left', right: 'Pan right', up: 'Pan up', down: 'Pan down', fit: 'Fit' }
  @Require onValueChange: (value: LumenMediaViewportValue) => void = (_value: LumenMediaViewportValue) => {}
  formatZoom: (zoom: number) => string = (zoom: number) => `${Math.round(zoom * 100)}%`
  @BuilderParam content: () => void = this.emptyContent
  @State private viewportWidth: number = 0
  @State private viewportHeight: number = 0
  private gestureStart: LumenMediaViewportValue = { x: 0, y: 0, zoom: 1 }
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  private current(): LumenMediaViewportValue { return normalizeLumenMediaViewport(this.value, this.maxZoom) }
  private propose(next: LumenMediaViewportValue): void {
    const normalized = normalizeLumenMediaViewport(next, this.maxZoom)
    if (!this.isDisabled && !lumenMediaViewportEqual(normalized, this.current())) this.onValueChange(normalized)
  }
  private actionDisabled(action: LumenMediaViewportAction): boolean { return this.isDisabled || lumenMediaViewportEqual(this.current(), applyLumenMediaViewportAction(this.current(), action, this.maxZoom)) }
  @Builder action(label: string, action: LumenMediaViewportAction) {
    LumenButton({ label, intent: LumenButtonIntent.Secondary, isDisabled: this.actionDisabled(action), onPress: () => { this.propose(applyLumenMediaViewportAction(this.current(), action, this.maxZoom)) } })
  }
  build() {
    Column({ space: LumenSpacing.sm }) {
      LumenText({ text: this.label, variant: LumenTextVariant.Label })
      Stack() {
        Stack() { this.content() }.width('100%').height('100%')
          .scale({ x: this.current().zoom, y: this.current().zoom })
          .translate({ x: this.current().x * this.viewportWidth * (this.current().zoom - 1) / 2, y: this.current().y * this.viewportHeight * (this.current().zoom - 1) / 2 })
      }.width('100%').aspectRatio(lumenMediaRatio(this.imageAspectRatio)).clip(true)
        .backgroundColor(this.lumenTheme.colors.surfaceMuted).borderRadius(LumenRadius.md)
        .onAreaChange((_old: Area, area: Area) => { this.viewportWidth = Number(area.width); this.viewportHeight = Number(area.height) })
        .gesture(GestureGroup(GestureMode.Exclusive,
          PinchGesture({ fingers: 2 }).onActionStart(() => { this.gestureStart = this.current() })
            .onActionUpdate((event: GestureEvent) => { this.propose({ x: this.gestureStart.x, y: this.gestureStart.y, zoom: this.gestureStart.zoom * event.scale }) }),
          PanGesture({ fingers: 1 }).onActionStart(() => { this.gestureStart = this.current() })
            .onActionUpdate((event: GestureEvent) => { this.propose(panLumenMediaViewport(this.gestureStart, event.offsetX, event.offsetY, this.viewportWidth, this.viewportHeight, this.maxZoom)) })
        ))
      LumenText({ text: this.formatZoom(this.current().zoom), variant: LumenTextVariant.Caption })
      LumenButtonGroup() {
        this.action(this.labels.zoomIn, LumenMediaViewportAction.ZoomIn)
        this.action(this.labels.zoomOut, LumenMediaViewportAction.ZoomOut)
        this.action(this.labels.fit, LumenMediaViewportAction.Fit)
      }
      LumenButtonGroup() {
        this.action(this.labels.left, LumenMediaViewportAction.Left)
        this.action(this.labels.right, LumenMediaViewportAction.Right)
        this.action(this.labels.up, LumenMediaViewportAction.Up)
        this.action(this.labels.down, LumenMediaViewportAction.Down)
      }
    }.width('100%').alignItems(HorizontalAlign.Start)
  }
}
