import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import {
  LumenCardVariant,
  LumenSurfacePadding,
  LumenSurfaceRadius,
  lumenActionShouldNotify,
  lumenCardDotOpacity,
  lumenCardHalftone,
  lumenCardPalette,
  lumenColorWithAlpha,
  lumenDisabledOpacity,
  lumenSurfacePadding,
  lumenSurfaceRadius
} from './Styles'

@Component
struct CardHalftone {
  @Prop @Watch('paint') brand: string = ''
  @Prop @Watch('paint') dark: boolean = false
  @Prop @Watch('paint') band: number = 0
  private context: CanvasRenderingContext2D = new CanvasRenderingContext2D(new RenderingContextSettings(true))

  private paint(): void {
    const context = this.context
    context.clearRect(0, 0, context.width, context.height)
    for (let y = 3; y < this.band; y += 6) {
      const row = new Path2D()
      for (let x = 3; x < Math.min(context.width, 3072); x += 6) {
        row.moveTo(x + 2.3, y)
        row.arc(x, y, 2.3, 0, Math.PI * 2)
      }
      context.fillStyle = lumenColorWithAlpha(this.brand, lumenCardDotOpacity(this.dark, y, this.band))
      context.fill(row)
    }
  }

  build() {
    Canvas(this.context)
      .width('100%').height('100%')
      .hitTestBehavior(HitTestMode.None)
      .accessibilityLevel('no')
      .onReady(() => { this.paint() })
      .onAreaChange(() => { this.paint() })
  }
}

/**
 * Neutral or semantic bordered container. Passing `onPress` renders the card as a native button.
 * It hugs its content unless `fillsWidth` is set.
 */
@Component
export struct LumenCard {
  @Prop variant: LumenCardVariant = LumenCardVariant.Default
  @Prop inset: LumenSurfacePadding = LumenSurfacePadding.Xl
  @Prop cornerRadius: LumenSurfaceRadius = LumenSurfaceRadius.Lg
  @Prop isDisabled: boolean = false
  @Prop fillsWidth: boolean = false
  onPress?: () => void
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  @Builder
  emptyContent() {
  }

  @BuilderParam content: () => void = this.emptyContent

  @Builder cardEdge() {
    if (lumenCardHalftone(this.variant, this.lumenTheme.dots, this.inset) > 0) {
      CardHalftone({
        brand: this.lumenTheme.colors.brandSolid,
        dark: this.lumenTheme.isDark,
        band: lumenCardHalftone(this.variant, this.lumenTheme.dots, this.inset)
      })
    }
  }

  @Styles
  cardFrame() {
    .constraintSize({ minWidth: this.fillsWidth ? '100%' : 0 })
    .backgroundColor(lumenCardPalette(this.lumenTheme.colors, this.variant).background)
    .background(this.cardEdge)
    .borderRadius(lumenSurfaceRadius(this.cornerRadius))
    .clip(lumenCardHalftone(this.variant, this.lumenTheme.dots, this.inset) > 0)
    .borderWidth(1)
    .borderColor(lumenCardPalette(this.lumenTheme.colors, this.variant).border)
  }

  build() {
    if (this.onPress === undefined) {
      Column() {
        this.content()
      }
      .alignItems(HorizontalAlign.Start)
      .padding(lumenSurfacePadding(this.inset))
      .cardFrame()
    } else {
      Button({ type: ButtonType.Normal, stateEffect: true }) {
        Column() {
          this.content()
        }
        .alignItems(HorizontalAlign.Start)
        .padding(lumenSurfacePadding(this.inset))
      }
      .cardFrame()
      .enabled(!this.isDisabled)
      .opacity(this.isDisabled ? lumenDisabledOpacity : 1)
      .onClick(() => {
        if (lumenActionShouldNotify(this.isDisabled)) {
          this.onPress?.()
        }
      })
    }
  }
}
