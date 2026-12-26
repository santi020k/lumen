import { bindLumenVoiceRecorder } from '@santi020k/lumen-core/voice-recorder'

import { createRootBindingController } from './root-bindings.js'

const { clear, init } = createRootBindingController(
  '[data-ui-voice-recorder]:not([data-ui-owner], [data-ui-owner] *)',
  bindLumenVoiceRecorder
)

export const runtimeController = { cleanup: clear, init }
