import { UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'

export default class EntryAbility extends UIAbility {
  onCreate(): void {
    AppStorage.setOrCreate('lumenShareContext', this.context)
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    windowStage.loadContent('pages/Index').catch(() => {
      console.error('Lumen ArkUI playground could not load its initial page. Rebuild the consumer and try again.')
    })
  }
}
