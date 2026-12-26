import { defineLumenElements } from '@santi020k/lumen-elements/define'

import '@santi020k/lumen-elements/styles/components/button.css'
import '@santi020k/lumen-elements/styles/components/choice-list.css'
import '@santi020k/lumen-elements/styles/components/input.css'
import '@santi020k/lumen-elements/styles/components/progress.css'
import '@santi020k/lumen-elements/styles/components/radio-card.css'
import '@santi020k/lumen-elements/styles/components/textarea.css'
import './question-form.css'

import { bindQuestionForm } from './question-form-controller.js'

defineLumenElements(['Button', 'ChoiceList', 'Input', 'Progress', 'RadioCard', 'Textarea'])

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-question-form]')) bindQuestionForm(form)

export { bindQuestionForm }
