import { UIContext } from '@kit.ArkUI'

/** The system text scale: how many vp one fp takes. Layouts stack their columns when text is large. */
export function lumenFontScale(context: UIContext): number {
  return context.px2vp(context.fp2px(1))
}
