import { Configuration, UIAbility } from '@kit.AbilityKit'
import { window } from '@kit.ArkUI'

export default class EntryAbility extends UIAbility {
  onCreate(): void {
    AppStorage.setOrCreate('lumenShareContext', this.context)
  }

  // The 'System' language choice follows the device without a restart.
  onConfigurationUpdate(configuration: Configuration): void {
    if (configuration.language !== undefined && configuration.language.length > 0) {
      AppStorage.setOrCreate<string>('lumenPlaygroundSystemLanguage', configuration.language)
    }
  }

  onWindowStageCreate(windowStage: window.WindowStage): void {
    windowStage.loadContent('pages/Index').catch(() => {
      console.error('Lumen ArkUI playground could not load its initial page. Rebuild the consumer and try again.')
    })
  }
}
