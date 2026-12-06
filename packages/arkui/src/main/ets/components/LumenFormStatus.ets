import { LumenThemeValues, lumenThemeValues } from '../theme/ThemeValues'
import { LumenTypography } from '../tokens/Tokens.generated'
import { announceLumenFormMessage } from './FormAccessibility'

/** Internal result status with an update announcement and readable persistent copy. */
@Component
export struct LumenFormStatus {
  @Prop @Watch('announce') message: string = ''
  @Prop isError: boolean = false
  @StorageProp('lumenTheme') lumenTheme: LumenThemeValues = lumenThemeValues(false)

  aboutToAppear(): void {
    this.announce()
  }

  private announce(): void {
    const context = this.getUIContext().getHostContext()
    if (context !== undefined) announceLumenFormMessage(this.message, context.applicationInfo.name)
  }

  build() {
    Text(this.message)
      .fontFamily(this.lumenTheme.fontFamily)
      .fontSize(LumenTypography.smSize)
      .fontColor(this.isError ? this.lumenTheme.colors.danger : this.lumenTheme.colors.inkSoft)
  }
}
