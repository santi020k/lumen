import { common } from '@kit.AbilityKit'
import {
  LumenButton,
  LumenButtonIntent,
  LumenText,
  LumenTextVariant
} from '@santi020k/lumen-arkui'
import { StudioSection } from './PlaygroundChrome'
import { PlaygroundCopy, playgroundCopy, resolvePlaygroundLanguage } from './PlaygroundCopy'

@Component
export struct PlaygroundLinks {
  @StorageProp('lumenPlaygroundLanguage') languagePreference: string = 'system'
  @StorageProp('lumenPlaygroundSystemLanguage') systemLanguage: string = 'en'
  @State unavailableUrl: string = ''

  private copy(): PlaygroundCopy {
    return playgroundCopy(resolvePlaygroundLanguage(this.languagePreference, this.systemLanguage))
  }

  private async open(path: string): Promise<void> {
    const uri = 'https://lumen.santi020k.com' + path
    const context = AppStorage.get<common.UIAbilityContext>('lumenShareContext')

    this.unavailableUrl = ''
    if (context === undefined) {
      this.unavailableUrl = uri
      return
    }

    try {
      await context.startAbility({ action: 'ohos.want.action.viewData', uri: uri })
    } catch (error) {
      this.unavailableUrl = uri
    }
  }

  @Builder
  website(label: string, path: string) {
    LumenButton({
      label: label,
      intent: LumenButtonIntent.Secondary,
      onPress: () => { this.open(path) }
    })
  }

  build() {
    StudioSection({ title: this.copy().aboutTitle, subtitle: this.copy().localData }) {
      this.website(this.copy().documentationLink, '/docs')
      this.website(this.copy().supportLink, '/support')
      this.website(this.copy().privacyLink, '/privacy')
      if (this.unavailableUrl.length > 0) {
        LumenText({ text: this.copy().browserUnavailable + ' ' + this.unavailableUrl, variant: LumenTextVariant.Caption })
      }
    }
  }
}
