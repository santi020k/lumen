import { defineLumenElements } from '@santi020k/lumen-elements/define'

import '@santi020k/lumen-elements/styles/components/button.css'
import '@santi020k/lumen-elements/styles/components/field.css'
import '@santi020k/lumen-elements/styles/components/field-error.css'
import '@santi020k/lumen-elements/styles/components/label.css'
import '@santi020k/lumen-elements/styles/components/spinner.css'

export { bindCaptchaField, type CaptchaCallbacks, type CaptchaMount } from './captcha-controller.js'

defineLumenElements(['Button', 'Field', 'FieldError', 'Label', 'Spinner'])
