import { UIContext } from '@kit.ArkUI'

export function lumenNativeLabel(ui: UIContext, resource: Resource, fallback: string): string {
  try {
    return ui.getHostContext()?.resourceManager.getStringSync(resource.id) ?? fallback
  } catch {
    return fallback
  }
}
