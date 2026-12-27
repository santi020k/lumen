import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenText } from './LumenText'
import { LumenQRCodeCorrection, LumenQRCodeError, lumenQRCodeMatrix, lumenQRCodeSize } from './QRCode'
import { LumenQRCodeDrawing, LumenQRCodeStyle, lumenQRCodeDrawing } from './QRCodeDrawing'
import { LumenTextTone, LumenTextVariant } from './Styles'

/** Offline QR code with an optional bundled image. */
@Component
export struct LumenQRCode {
  @Require @Prop @Watch('encodeValue') value: string = ''
  @Require @Prop label: string = ''
  @Prop @Watch('encodeValue') correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium
  @Prop @Watch('encodeValue') quietZone: number = 4
  @Prop @Watch('encodeValue') qrStyle: LumenQRCodeStyle = new LumenQRCodeStyle()
  @Prop @Watch('encodeValue') logo: Resource | undefined = undefined
  @Prop qrSize: number = 160
  @Prop showValue: boolean = true
  @Prop errorLabel: string = 'Unable to generate QR code'
  @State private drawing: LumenQRCodeDrawing | undefined = undefined
  private context: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true))

  aboutToAppear(): void { this.encodeValue() }

  encodeValue(): void {
    const logo = this.logo !== undefined
    const matrix = lumenQRCodeMatrix(this.value, this.correction, this.quietZone, logo)
    this.drawing = matrix.error === LumenQRCodeError.None
      ? lumenQRCodeDrawing(matrix.modules, this.quietZone, this.qrStyle, logo) : undefined
    this.paint()
  }

  private paint(): void {
    const ctx = this.context
    const drawing = this.drawing
    if (drawing === undefined || ctx.width <= 0 || ctx.height <= 0) return
    ctx.save()
    ctx.fillStyle = drawing.background
    ctx.fillRect(0, 0, ctx.width, ctx.height)
    const side = drawing.side
    ctx.scale(ctx.width / side, ctx.height / side)
    if (drawing.gradientColor.length > 0) {
      const half = side / 2
      const gradient = drawing.gradient === 'radial'
        ? ctx.createRadialGradient(half, half, 0, half, half, half)
        : ctx.createLinearGradient(0, 0, side, side)
      gradient.addColorStop(0, drawing.color)
      gradient.addColorStop(1, drawing.gradientColor)
      ctx.fillStyle = gradient
    } else {
      ctx.fillStyle = drawing.color
    }
    ctx.fill(new Path2D(drawing.modules))
    if (drawing.cornerColor.length > 0) ctx.fillStyle = drawing.cornerColor
    ctx.fill(new Path2D(drawing.markers), 'evenodd')
    ctx.restore()
  }

  private logoWidth(): number {
    const drawing = this.drawing
    return drawing === undefined ? 0 : lumenQRCodeSize(this.qrSize) * drawing.logo / drawing.side
  }

  build() {
    Column({ space: LumenSpacing.sm }) {
      if (this.drawing !== undefined) {
        Stack({ alignContent: Alignment.Center }) {
          Canvas(this.context)
            .width('100%').height('100%')
            .onReady(() => { this.paint() })
            .onAreaChange(() => { this.paint() })
          if (this.logo !== undefined) {
            Image(this.logo).width(this.logoWidth()).height(this.logoWidth())
              .objectFit(ImageFit.Contain).draggable(false).accessibilityLevel('no')
          }
        }
        .width(lumenQRCodeSize(this.qrSize)).height(lumenQRCodeSize(this.qrSize))
        .accessibilityGroup(true).accessibilityText(this.label).accessibilityLevel('yes')
        if (this.showValue) { LumenText({ text: this.value, variant: LumenTextVariant.Caption }) }
      } else {
        LumenText({ text: this.errorLabel, tone: LumenTextTone.Danger })
      }
    }.constraintSize({ maxWidth: '100%' })
  }
}
