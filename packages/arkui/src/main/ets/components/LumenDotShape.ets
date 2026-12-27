import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { DotCanvas } from './DotCanvas'
import { DotMask, dotShapeGap } from './DotModel'
import { DotCanvasBox, DotShapeScene, LumenDotTone, lumenDotAccessibilityLevel, lumenDotCanvasBox, lumenDotCount,
  lumenDotInks, lumenDotMask, lumenDotMaskScale, lumenDotShapeName, lumenDotTextSize,
  lumenDotVectorWidth } from './Dots'

/**
 * Text or one filled vector path drawn in dots. A new value sends the same dots to the new shape. Text
 * stays a real Text for assistive technology; a path without a label is decorative. Pass a path as SVG
 * commands with the size of its view box. Text uses the system font, because an API12 canvas can't draw
 * fonts that an app registers. API12 has no system reduced-motion query; reducedMotion defaults true.
 */
@Component
export struct LumenDotShape {
  @Prop @Watch('place') text: string = ''
  @Prop @Watch('place') path: string = ''
  @Prop @Watch('place') viewWidth: number = 24
  @Prop @Watch('place') viewHeight: number = 24
  @Prop label: string = ''
  @Prop @Watch('place') count: number | undefined = undefined
  @Prop @Watch('place') shapeSize: number = 64
  @Prop @Watch('recolor') tone: LumenDotTone = LumenDotTone.Brand
  @Prop @Watch('changeInteraction') interactive: boolean = true
  @Prop @Watch('changeInteraction') reducedMotion: boolean = true
  @StorageProp('lumenTheme') @Watch('recolor') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @State private box: DotCanvasBox = new DotCanvasBox(0, 0, 0, 1)
  @State private showsText: boolean = false
  private shapeWidth: number = 0
  private shapeHeight: number = 0
  private scene: DotShapeScene = new DotShapeScene()
  private canvas: DotCanvas = new DotCanvas(this.scene)

  aboutToAppear(): void {
    this.canvas.attach(this.getUIContext())
    this.changeInteraction()
    this.recolor()
  }
  aboutToDisappear(): void { this.canvas.detach() }

  private reacts(): boolean { return this.interactive && !this.reducedMotion }
  private changeInteraction(): void {
    if (!this.reacts()) this.scene.stopHover()
    this.canvas.loop.setStill(this.reducedMotion)
  }
  private recolor(): void {
    this.canvas.inks = lumenDotInks(this.lumenTheme.colors, this.tone)
    this.canvas.loop.wake()
  }
  private measured(area: Area): void {
    this.shapeWidth = Number(area.width)
    this.shapeHeight = Number(area.height)
    this.box = lumenDotCanvasBox(this.shapeWidth, this.shapeHeight, 0.12, this.getUIContext().vp2px(1))
    this.canvas.box = this.box
    this.place()
  }
  private place(): void {
    if (this.box.width === 0) {
      this.scene.clear()
      return
    }
    const mask = this.drawMask()
    if (mask === undefined) this.scene.clear()
    else {
      this.scene.place(mask, this.shapeWidth, this.shapeHeight, lumenDotCount(this.count),
        dotShapeGap(this.shapeSize), this.text.length > 0 ? this.text : this.path)
    }
    this.showsText = this.scene.dotCount === 0
    this.canvas.loop.wake()
  }
  private drawMask(): DotMask | undefined {
    const ui = this.getUIContext()
    const scale = lumenDotMaskScale(this.shapeWidth, this.shapeHeight)
    const width = this.shapeWidth * scale
    const height = this.shapeHeight * scale
    try {
      const context = new OffscreenCanvasRenderingContext2D(width, height, new RenderingContextSettings(true))
      context.fillStyle = '#000000'
      if (this.text.length > 0) {
        const size = ui.px2vp(ui.fp2px(this.shapeSize)) * scale
        context.font = `bold ${size}vp sans-serif`
        context.font = `bold ${lumenDotTextSize(size, context.measureText(this.text).width, width)}vp sans-serif`
        context.textAlign = 'center'
        context.textBaseline = 'middle'
        context.fillText(this.text, width / 2, height / 2)
      } else {
        // Path commands are in px, the canvas in vp.
        context.scale(ui.vp2px(width) / this.viewWidth, ui.vp2px(height) / this.viewHeight)
        context.fill(new Path2D(this.path))
      }
      const image = context.getImageData(0, 0, width, height)
      return lumenDotMask(image.data, image.width, image.height, this.shapeWidth, this.shapeHeight)
    } catch {
      return undefined
    }
  }
  private pointed(event: MouseEvent): void {
    if (!this.reacts() || event.action !== MouseAction.Move) return
    this.scene.hover(event.x, event.y)
    this.canvas.loop.wake()
  }

  build() {
    Column() {
      if (this.text.length > 0) {
        Text(this.text)
          .fontWeight(FontWeight.Bold)
          .minFontSize(8)
          .maxFontSize(this.shapeSize)
          .maxLines(1)
          .fontColor(this.showsText ? lumenDotInks(this.lumenTheme.colors, this.tone)[0] : Color.Transparent)
          .accessibilityText(lumenDotShapeName(this.text, this.label))
          .onAreaChange((_old: Area, area: Area) => { this.measured(area) })
      } else if (this.path.length > 0) {
        Column()
          .width(lumenDotVectorWidth(this.shapeSize, this.viewWidth, this.viewHeight))
          .height(this.shapeSize)
          .accessibilityText(this.label.trim())
          .accessibilityLevel(lumenDotAccessibilityLevel(this.label))
          .onAreaChange((_old: Area, area: Area) => { this.measured(area) })
      }
      if (this.box.width > 0) {
        Canvas(this.canvas.context)
          .width(this.box.width)
          .height(this.box.height)
          .position({ x: -this.box.bleed, y: -this.box.bleed })
          .scale({ x: 1 / this.box.scale, y: 1 / this.box.scale, centerX: 0, centerY: 0 })
          .hitTestBehavior(HitTestMode.None)
          .accessibilityLevel('no')
          .onReady(() => { this.canvas.loop.setReady() })
      }
    }
    .onMouse((event: MouseEvent) => { this.pointed(event) })
    .onHover((inside: boolean) => { if (!inside) this.scene.stopHover() })
    .onVisibleAreaChange([0, 1], (_visible: boolean, ratio: number) => { this.canvas.loop.setVisible(ratio > 0) })
  }
}
