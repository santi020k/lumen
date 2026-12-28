import { enhanceLumenForm } from '@santi020k/lumen-core/form-controller'

import { queryScope } from '../scope.js'

export { initFields } from './fields.js'

export const initForms = (scope: ParentNode): void => {
  for (const form of queryScope(scope, 'form[data-ui-form]', 'form')) enhanceLumenForm(form)
}
