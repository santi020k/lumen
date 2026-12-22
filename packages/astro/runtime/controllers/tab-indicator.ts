import { bindLumenTabIndicator } from '@santi020k/lumen-core'

import { createRootBindingController } from './root-bindings.js'

const tabIndicatorSelector = '[data-ui-tab-indicator]'

const controller = createRootBindingController(tabIndicatorSelector, bindLumenTabIndicator)

export const initTabIndicatorControllers = controller.init
