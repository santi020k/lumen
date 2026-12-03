import { LumenSpacing } from '../tokens/Tokens.generated'
import { LumenText } from './LumenText'
import { LumenQRCodeCorrection, LumenQRCodeError, LumenQRCodeMatrix, lumenQRCodeMatrix, lumenQRCodePath, lumenQRCodeSize } from './QRCode'
import { LumenTextTone, LumenTextVariant } from './Styles'

/** Fully offline QR matrix; black/white are scanner requirements rather than theme colors. */
@Component
export struct LumenQRCode {
  @Require @Prop @Watch('encodeValue') value: string = ''
  @Require @Prop label: string = ''
  @Prop @Watch('encodeValue') correction: LumenQRCodeCorrection = LumenQRCodeCorrection.Medium
  @Prop @Watch('encodeValue') quietZone: number = 4
  @Prop qrSize: number = 160
  @Prop showValue: boolean = true
  @Prop errorLabel: string = 'Unable to generate QR code'
  @State private matrix: LumenQRCodeMatrix = { error: LumenQRCodeError.Empty, modules: [], dimension: 0 }
  @State private commands: string = ''
  aboutToAppear(): void { this.encodeValue() }
  encodeValue(): void { this.matrix = lumenQRCodeMatrix(this.value, this.correction, this.quietZone); this.commands = lumenQRCodePath(this.matrix.modules) }
  build() {
    Column({ space: LumenSpacing.sm }) {
      if (this.matrix.error === LumenQRCodeError.None) {
        Shape() { Path().commands(this.commands).fill(Color.Black).strokeWidth(0) }
          .viewPort({ x: '0px', y: '0px', width: `${this.matrix.dimension}px`, height: `${this.matrix.dimension}px` })
          .width(lumenQRCodeSize(this.qrSize)).height(lumenQRCodeSize(this.qrSize)).backgroundColor(Color.White)
          .accessibilityGroup(true).accessibilityText(this.label).accessibilityLevel('yes')
        if (this.showValue) { LumenText({ text: this.value, variant: LumenTextVariant.Caption }) }
      } else {
        LumenText({ text: this.errorLabel, tone: LumenTextTone.Danger })
      }
    }.constraintSize({ maxWidth: '100%' })
  }
}
