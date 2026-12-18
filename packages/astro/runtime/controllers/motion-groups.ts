import {
  bindLumenChartMotion,
  bindLumenMotionGroup,
  type LumenWorkflowDuration,
  resolveLumenMotionGroupStagger
} from '@santi020k/lumen-core'

import { createRootBindingController } from './root-bindings.js'

export const motionGroupSelector = '[data-ui-chart-motion], [data-ui-motion-group]'

const readDuration = (root: HTMLElement): LumenWorkflowDuration => {
  const duration = root.dataset.uiMotionDuration

  return duration === 'fast' || duration === 'slow' ? duration : 'standard'
}

const bind = (root: HTMLElement): (() => void) => {
  if (root.hasAttribute('data-ui-chart-motion')) return bindLumenChartMotion(root, readDuration(root))

  const { uiMotionEnterExit, uiMotionMaxDelay, uiMotionStagger } = root.dataset
  const { maxDelay, stagger } = resolveLumenMotionGroupStagger(uiMotionStagger, uiMotionMaxDelay)

  return bindLumenMotionGroup(root, {
    duration: readDuration(root),
    enterExit: uiMotionEnterExit !== 'false',
    maxDelay,
    stagger
  })
}

const controller = createRootBindingController(motionGroupSelector, bind)

export const initMotionGroupControllers = controller.init
export const clearMotionGroupControllers = controller.clear
