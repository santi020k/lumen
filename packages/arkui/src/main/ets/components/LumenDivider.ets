import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'

/** A one-vp horizontal separator, hidden from assistive technology. */
@Component
export struct LumenDivider {
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  build() {
    Divider()
      .strokeWidth(1)
      .color(this.lumenTheme.colors.line)
      .width('100%')
      .accessibilityLevel('no')
  }
}
