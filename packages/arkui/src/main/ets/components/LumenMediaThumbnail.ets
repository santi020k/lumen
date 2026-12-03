import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenRadius, LumenSpacing, LumenTypography } from '../tokens/Tokens.generated'
import { LumenMediaState, lumenMediaOrder, lumenMediaThumbnailDisabled } from './Media'
import { LumenSpinner } from './LumenSpinner'
import { lumenDisabledOpacity } from './Styles'

/** Host controls selection, image content, loading/error status, and ordering. */
@Component
export struct LumenMediaThumbnail {
  @Require @Prop label: string = ''
  @Prop selected: boolean = false
  @Prop isDisabled: boolean = false
  @Prop order: number = 0
  @Prop state: LumenMediaState = LumenMediaState.Ready
  @Prop loadingLabel: string = 'Loading media'
  @Prop errorLabel: string = 'Media unavailable'
  @Prop orderLabel: string = ''
  @Require onSelectionChange: (selected: boolean) => void = (_selected: boolean) => {}
  @BuilderParam content: () => void = this.emptyContent
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)
  @Builder emptyContent() {}
  private disabled(): boolean { return lumenMediaThumbnailDisabled(this.isDisabled, this.state) || this.label.trim().length === 0 }
  private stateLabel(): string { return this.state === LumenMediaState.Loading ? this.loadingLabel : this.state === LumenMediaState.Error ? this.errorLabel : '' }
  build() {
    Toggle({ type: ToggleType.Button, isOn: this.selected }) {
      Column({ space: LumenSpacing.xs }) {
        Stack() {
          Column() { this.content() }.width('100%').accessibilityLevel('no-hide-descendants').hitTestBehavior(HitTestMode.None)
          if (this.state === LumenMediaState.Loading) { LumenSpinner({ decorative: true }) }
        }.width('100%').aspectRatio(1).clip(true)
        Text(this.label).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.smSize).fontColor(this.lumenTheme.colors.ink).maxLines(2)
        if (this.state !== LumenMediaState.Ready) {
          Text(this.stateLabel()).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkSoft)
        }
        if (lumenMediaOrder(this.order) > 0) {
          Text(this.orderLabel || String(lumenMediaOrder(this.order))).fontFamily(this.lumenTheme.fontFamily).fontSize(LumenTypography.xsSize).fontColor(this.lumenTheme.colors.inkSoft)
        }
      }.padding(LumenSpacing.sm)
    }.width('100%').constraintSize({ minWidth: 44, minHeight: 44 }).height('auto')
      .backgroundColor(this.lumenTheme.colors.surface).selectedColor(this.lumenTheme.colors.brandSoft)
      .border({ width: 1, color: this.selected ? this.lumenTheme.colors.brand : this.lumenTheme.colors.line }).borderRadius(LumenRadius.md)
      .accessibilityText(this.label).accessibilityDescription([this.orderLabel, this.stateLabel()].filter((text: string) => text.length > 0).join('. '))
      .enabled(!this.disabled()).opacity(this.isDisabled ? lumenDisabledOpacity : 1)
      .onChange((selected: boolean) => { if (!this.disabled() && selected !== this.selected) this.onSelectionChange(selected) })
  }
}
