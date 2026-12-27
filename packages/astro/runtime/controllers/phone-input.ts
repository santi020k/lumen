import {
  getLumenPhoneCaret,
  getLumenPhoneCountry,
  type LumenPhoneCountryOptions,
  type LumenPhoneNumber,
  resolveLumenPhoneBackspace,
  resolveLumenPhoneNumber
} from '@santi020k/lumen-core/phone'
import { getLoadedLumenPhoneFlagSource, loadLumenPhoneFlagSource } from '@santi020k/lumen-core/phone-flags'

import { getScopeTarget } from '../relationships.js'
import { queryScope } from '../scope.js'

const phoneInputSelector = '[data-ui-phone-input]'
const phoneCommits = new WeakMap<HTMLInputElement, () => void>()
const resetRoots = new WeakSet<Node>()
const flagRegions = new WeakMap<HTMLElement, string>()

const isQueryRoot = (root: Node): root is Document | DocumentFragment | Element =>
  'querySelectorAll' in root && typeof root.querySelectorAll === 'function'

const bindPhoneResets = (input: HTMLInputElement): void => {
  const scope = input.getRootNode()

  if (!isQueryRoot(scope) || resetRoots.has(scope)) return

  resetRoots.add(scope)

  scope.addEventListener(
    'reset',
    event => {
      // Wait for the native reset default action.
      setTimeout(() => {
        if (event.defaultPrevented) return

        for (const current of scope.querySelectorAll<HTMLInputElement>('.ui-phone-input__number')) {
          if (current.isConnected && current.getRootNode() === scope && current.form === event.target) {
            phoneCommits.get(current)?.()
          }
        }
      })
    },
    { capture: true }
  )
}

const getPhoneOptions = (root: HTMLElement): LumenPhoneCountryOptions => {
  const locale = root.lang || root.ownerDocument.documentElement.lang || undefined

  return locale ? { locale } : {}
}

const resolvePhoneInput = (
  countrySelect: HTMLSelectElement,
  numberInput: HTMLInputElement,
  phoneOptions: LumenPhoneCountryOptions
): LumenPhoneNumber | undefined => {
  const selectedOption = countrySelect.selectedOptions[0]
  const regionCode = selectedOption?.dataset.region ?? countrySelect.value
  const country = getLumenPhoneCountry(regionCode, phoneOptions)

  if (!country) return undefined

  const detectedPhoneNumber = resolveLumenPhoneNumber(country, numberInput.value, phoneOptions)

  const detectedCountryIsAllowed = Array.from(countrySelect.options).some(
    option => option.value === detectedPhoneNumber.country.regionCode
  )

  return detectedCountryIsAllowed
    ? detectedPhoneNumber
    : resolveLumenPhoneNumber(
        country,
        detectedPhoneNumber.nationalNumber.startsWith('+')
          ? detectedPhoneNumber.nationalNumber.slice(1)
          : detectedPhoneNumber.nationalNumber,
        phoneOptions
      )
}

const getPhoneErrorMessage = (root: HTMLElement, phoneNumber: LumenPhoneNumber): string => {
  if (root.dataset.errorMessage) return root.dataset.errorMessage

  if (root.dataset.showValidationError === 'false' || !phoneNumber.nationalNumber || phoneNumber.isValid) return ''

  return root.dataset.invalidNumberMessage ?? 'Enter a complete phone number.'
}

const syncPhoneValidation = (
  root: HTMLElement,
  numberInput: HTMLInputElement,
  phoneNumber: LumenPhoneNumber,
  descriptions: string[]
): void => {
  const errorMessage = getPhoneErrorMessage(root, phoneNumber)
  const error = getScopeTarget(root, root.dataset.errorId ?? '')
  const describedBy = [...descriptions, ...(errorMessage && error ? [error.id] : [])].join(' ')

  if (describedBy) numberInput.setAttribute('aria-describedby', describedBy)
  else numberInput.removeAttribute('aria-describedby')

  numberInput.setCustomValidity(errorMessage)

  numberInput.setAttribute('aria-invalid', String(Boolean(errorMessage)))

  root.dataset.invalid = String(Boolean(errorMessage))

  if (error) {
    error.textContent = errorMessage

    error.hidden = !errorMessage
  }

  if (errorMessage && error) numberInput.setAttribute('aria-errormessage', error.id)
  else numberInput.removeAttribute('aria-errormessage')
}

// Until a region's flag arrives, or if it can't load, the image stays empty rather than keeping
// another country's flag. A newer region wins over a slower earlier response.
const showPhoneFlag = async (root: HTMLElement, flag: HTMLImageElement, region: string): Promise<void> => {
  const loaded = getLoadedLumenPhoneFlagSource(region)

  if (loaded) {
    flag.src = loaded

    return
  }

  flag.removeAttribute('src')

  const source = await loadLumenPhoneFlagSource(region)

  if (source && flagRegions.get(root) === region) flag.src = source
}

const syncPhoneCountry = (root: HTMLElement, phoneNumber: LumenPhoneNumber): void => {
  const flag = root.querySelector<HTMLImageElement>('[data-slot="country-flag"] img')
  const region = phoneNumber.country.regionCode

  // The server rendered the first region's flag; each later region loads its own.
  if (flag && flagRegions.get(root) !== region) {
    flagRegions.set(root, region)

    showPhoneFlag(root, flag, region).catch(() => undefined)
  }

  const code = root.querySelector('[data-ui-phone-code]')

  if (code) code.textContent = phoneNumber.country.callingCode
}

export const initPhoneInputControllers = (scope: ParentNode): void => {
  for (const root of queryScope(scope, phoneInputSelector)) {
    const countrySelect = root.querySelector<HTMLSelectElement>('.ui-phone-input__country')
    const numberInput = root.querySelector<HTMLInputElement>('.ui-phone-input__number')

    if (!countrySelect || !numberInput) continue

    bindPhoneResets(numberInput)

    if (root.dataset.uiPhoneBound === 'true') continue

    root.dataset.uiPhoneBound = 'true'

    root.dataset.phoneEnhanced = 'true'

    // The server rendered the flag of the option it selected, which a restored form value doesn't change.
    const renderedRegion = [...countrySelect.options].find(option => option.defaultSelected)?.value

    if (renderedRegion) flagRegions.set(root, renderedRegion)

    const errorId = root.dataset.errorId ?? ''
    const descriptions = (numberInput.getAttribute('aria-describedby') ?? '')
      .split(' ')
      .filter(id => id && id !== errorId)

    let committedValue = numberInput.value

    const commit = (): void => {
      const phoneNumber = resolvePhoneInput(countrySelect, numberInput, getPhoneOptions(root))

      committedValue = numberInput.value

      if (!phoneNumber) return

      numberInput.value = phoneNumber.nationalNumber

      committedValue = phoneNumber.nationalNumber

      countrySelect.value = phoneNumber.country.regionCode

      syncPhoneValidation(root, numberInput, phoneNumber, descriptions)

      syncPhoneCountry(root, phoneNumber)

      root.dataset.e164 = phoneNumber.e164 ?? ''

      root.dataset.valid = String(phoneNumber.isValid)

      root.dispatchEvent(
        new CustomEvent('ui:phone-change', {
          bubbles: true,
          detail: phoneNumber
        })
      )
    }

    countrySelect.addEventListener('change', commit)

    numberInput.addEventListener('input', event => {
      let value = numberInput.value
      let caret = numberInput.selectionStart ?? value.length

      if ('inputType' in event && event.inputType === 'deleteContentBackward') {
        const edit = resolveLumenPhoneBackspace(committedValue, value, caret)

        if (edit) {
          caret = edit.caret
          value = edit.value
          numberInput.value = value
        }
      }

      commit()

      if (caret < value.length) {
        const position = getLumenPhoneCaret(value, caret, numberInput.value)

        numberInput.setSelectionRange(position, position)
      }
    })

    phoneCommits.set(numberInput, commit)

    commit()
  }
}
