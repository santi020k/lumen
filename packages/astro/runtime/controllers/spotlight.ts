import { createLumenSpotlightController } from '@santi020k/lumen-core'

import { createRootBindingController } from './root-bindings.js'

export const spotlightSelector = '[data-ui-visual-effect="spotlight"]'

const controller = createRootBindingController(spotlightSelector, createLumenSpotlightController)

export const initSpotlightControllers = controller.init
export const clearSpotlightControllers = controller.clear
