import { bindLumenThread } from '@santi020k/lumen-core'

import { createRootBindingController } from './root-bindings.js'

const controller = createRootBindingController('[data-ui-thread]', bindLumenThread)

export const runtimeController = { cleanup: controller.clear, init: controller.init }
