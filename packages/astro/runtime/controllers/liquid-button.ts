import { bindLumenLiquidButton } from '@santi020k/lumen-core/liquid-button'

import { createRootBindingController } from './root-bindings.js'

const controller = createRootBindingController('button[data-ui-liquid-button]', bindLumenLiquidButton)

export const runtimeController = { init: controller.init, cleanup: controller.clear }
