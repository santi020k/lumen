import {
  getLoadedLumenPhoneFlagSource,
  hasLumenPhoneFlag,
  loadLumenPhoneFlagSource
} from '@santi020k/lumen-core/phone-flags'
import {
  createEmptyLumenPhoneNumber,
  getLoadedLumenPhoneEngine,
  getLumenPhoneCaret,
  getLumenPhoneCountries,
  getLumenPhoneCountry,
  type LumenPhoneCountry,
  loadLumenPhoneEngine,
  resolveLumenPhoneBackspace,
  sanitizeLumenPhoneInput
} from '@santi020k/lumen-core/phone-loader'
import { createId, hasDocument } from './editorial-behaviors.js'
import {
  type LumenCustomElementRegistry,
  LumenElement,
  type LumenElementConfig,
  type LumenElementConstructor
} from './element-base.js'
import { observedAttributeNames } from './observed-attributes.js'

/**
 * Shows a region's flag in an image: at once when it's loaded, otherwise once it arrives. Until then,
 * or if it can't load, the image stays empty rather than keeping another country's flag. `isCurrent`
 * drops a response that a later region change has replaced.
 */
const showLumenPhoneFlag = async (
  image: HTMLImageElement,
  regionCode: string,
  isCurrent: () => boolean
): Promise<void> => {
  const loaded = getLoadedLumenPhoneFlagSource(regionCode)

  if (loaded) {
    image.src = loaded

    return
  }

  image.removeAttribute('src')

  const source = await loadLumenPhoneFlagSource(regionCode)

  if (source && isCurrent()) image.src = source
}

export class LumenCountryFlagElement extends LumenElement {
  static override config = {
    baseClassName: 'ui-country-flag',
    tagName: 'lumen-country-flag',
    observedAttributes: ['country', 'decorative', 'label']
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#renderFlag()
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (previous !== value && this.isConnected) this.#renderFlag()
  }

  #renderFlag() {
    const country = this.getAttribute('country') ?? ''
    const decorative = this.hasAttribute('decorative')

    this.setAttribute('aria-hidden', String(decorative))

    this.setAttribute('role', 'img')

    this.setAttribute('aria-label', this.getAttribute('label') ?? country.toUpperCase())

    this.dataset.slot = 'country-flag'

    if (!hasLumenPhoneFlag(country)) {
      this.textContent = country.toUpperCase().slice(0, 2)

      return
    }

    const current = this.firstElementChild
    const image = current instanceof HTMLImageElement ? current : document.createElement('img')

    image.alt = ''

    image.width = 24

    image.height = 18

    if (image !== current || this.childNodes.length !== 1) this.replaceChildren(image)

    showLumenPhoneFlag(image, country, () => this.getAttribute('country') === country).catch(() => undefined)
  }
}

export class LumenPhoneNumberElement extends LumenElement {
  static override config = {
    baseClassName: 'ui-phone-number',
    tagName: 'lumen-phone-number',
    observedAttributes: ['country', 'value', 'link', 'locale']
  }

  override connectedCallback() {
    super.connectedCallback()

    this.#renderNumber()
  }

  override attributeChangedCallback(name: string, previous: string | null, value: string | null) {
    super.attributeChangedCallback(name, previous, value)

    if (previous !== value && this.isConnected) this.#renderNumber()
  }

  #renderNumber() {
    const country = getLumenPhoneCountry(this.getAttribute('country') ?? 'US', {
      locale: this.getAttribute('locale') ?? 'en'
    })

    if (!country) {
      this.textContent = '—'

      return
    }

    const input = this.getAttribute('value') ?? ''
    const engine = getLoadedLumenPhoneEngine()

    // Until the phone engine loads, the number shows as written.
    if (!engine) this.#renderWhenLoaded().catch(() => undefined)

    const number = engine
      ? engine.resolveLumenPhoneNumber(country, input)
      : { ...createEmptyLumenPhoneNumber(country), nationalNumber: sanitizeLumenPhoneInput(input) }
    const flag = document.createElement('lumen-country-flag')

    flag.setAttribute('country', number.country.regionCode)

    flag.setAttribute('decorative', '')

    const text = document.createElement('span')

    text.textContent = number.e164 ?? (number.nationalNumber || '—')

    if (this.hasAttribute('link') && number.e164) {
      const link = document.createElement('a')

      link.href = `tel:${number.e164}`

      link.className = 'ui-phone-number'

      link.append(flag, text)

      this.replaceChildren(link)
    } else {
      this.replaceChildren(flag, text)
    }
  }

  async #renderWhenLoaded() {
    const engine = await loadLumenPhoneEngine()

    if (engine && this.isConnected) this.#renderNumber()
  }
}

class LumenPhoneInputBehaviorElement extends LumenElement {
  private countrySelect: HTMLSelectElement | undefined
  private eventController: AbortController | undefined
  private initializedInput: HTMLInputElement | undefined
  private numberInput: HTMLInputElement | undefined
  #awaitingEngine = false
  #committedValue = ''
  #flagRegion = ''

  get e164(): string | null {
    return this.dataset.e164 || null
  }

  get valid(): boolean {
    return this.dataset.valid === 'true'
  }

  get value(): string {
    return this.numberInput?.value ?? this.getAttribute('value') ?? ''
  }

  set value(value: string) {
    if (this.getAttribute('value') !== value || !this.numberInput) {
      this.setAttribute('value', value)

      return
    }

    // The attribute already holds this value, so no attribute change would clear what the user typed since.
    this.numberInput.value = value

    this.#commit()
  }

  override attributeChangedCallback(name: string, previousValue: string | null, value: string | null) {
    super.attributeChangedCallback(name, previousValue, value)

    if (previousValue === value || !this.numberInput || !this.countrySelect) return

    this.#syncInputAttributes()

    this.#syncCountrySubmission()

    if (
      ['disabled', 'readonly', 'required', 'error-message', 'show-validation-error', 'invalid-number-message'].includes(
        name
      )
    )
      this.#commit()

    if (name === 'value') {
      this.numberInput.value = value ?? ''

      this.#commit()
    }

    if (name === 'country' && value) {
      const countryOption = [...this.countrySelect.options].find(
        option => option.value === value || option.textContent.includes(`(${value})`)
      )

      if (countryOption) {
        this.countrySelect.value = countryOption.value

        this.#commit()
      }
    }
  }

  override connectedCallback() {
    super.connectedCallback()

    if (!hasDocument()) return

    this.#ensureControls()

    this.#bindControls()

    const controls = this.querySelector<HTMLElement>('.ui-phone-input')

    if (controls) controls.dataset.phoneEnhanced = 'true'

    this.#commit()
  }

  override disconnectedCallback() {
    this.eventController?.abort()

    this.eventController = undefined
  }

  #bindControls() {
    if (!this.countrySelect || !this.numberInput) return

    this.eventController?.abort()

    this.eventController = new AbortController()

    const options = { signal: this.eventController.signal }

    this.countrySelect.addEventListener(
      'change',
      () => {
        this.#commit()
      },
      options
    )

    this.numberInput.addEventListener(
      'input',
      event => {
        this.#commitInput(event)
      },
      options
    )

    const input = this.numberInput
    const form = input.form
    const signal = this.eventController.signal

    form?.addEventListener(
      'reset',
      event => {
        queueMicrotask(() => {
          const stale = signal.aborted || event.defaultPrevented || !this.isConnected

          if (stale || this.numberInput !== input || input.form !== form) return

          this.#commit()
        })
      },
      options
    )
  }

  #commitInput(event: Event) {
    const input = this.numberInput

    if (!input) return

    let value = input.value
    let caret = input.selectionStart ?? value.length

    if ('inputType' in event && event.inputType === 'deleteContentBackward') {
      const edit = resolveLumenPhoneBackspace(this.#committedValue, value, caret)

      if (edit) {
        caret = edit.caret
        value = edit.value
        input.value = value
      }
    }

    this.#commit()

    if (caret < value.length) {
      const position = getLumenPhoneCaret(value, caret, input.value)

      input.setSelectionRange(position, position)
    }
  }

  #commit() {
    if (!this.countrySelect || !this.numberInput) return

    this.#committedValue = this.numberInput.value

    const selectedOption = this.countrySelect.selectedOptions[0]
    const regionCode = selectedOption?.dataset.region ?? this.countrySelect.value
    const country = getLumenPhoneCountry(regionCode, this.#phoneOptions)

    if (!country) return

    const engine = getLoadedLumenPhoneEngine()

    // The application can supply or clear an error even before the engine can validate the number.
    if (!engine) {
      this.#syncValidation()

      this.#showCountry(country)

      this.#commitWhenLoaded().catch(() => undefined)

      return
    }

    const { resolveLumenPhoneNumber } = engine
    const detected = resolveLumenPhoneNumber(country, this.numberInput.value, this.#phoneOptions)
    const allowed = [...this.countrySelect.options].some(option => option.value === detected.country.regionCode)
    const phoneNumber = allowed
      ? detected
      : resolveLumenPhoneNumber(
          country,
          detected.nationalNumber.startsWith('+') ? detected.nationalNumber.slice(1) : detected.nationalNumber,
          this.#phoneOptions
        )

    this.numberInput.value = phoneNumber.nationalNumber

    this.#committedValue = phoneNumber.nationalNumber

    this.countrySelect.value = phoneNumber.country.regionCode

    this.#syncValidation(phoneNumber.nationalNumber.length > 0 && !phoneNumber.isValid)

    this.#showCountry(phoneNumber.country)

    this.dataset.e164 = phoneNumber.e164 ?? ''

    this.dataset.valid = String(phoneNumber.isValid)

    this.dispatchEvent(
      new CustomEvent('ui:phone-change', {
        bubbles: true,
        detail: phoneNumber
      })
    )
  }

  #syncValidation(invalidNumber = false) {
    if (!this.numberInput) return

    const invalidMessage = this.getAttribute('invalid-number-message') ?? 'Enter a complete phone number.'
    const errorMessage =
      this.getAttribute('error-message') ||
      (this.getAttribute('show-validation-error') !== 'false' && invalidNumber ? invalidMessage : '')

    this.numberInput.setCustomValidity(errorMessage)

    this.numberInput.setAttribute('aria-invalid', String(Boolean(errorMessage)))

    this.dataset.invalid = String(Boolean(errorMessage))

    const controls = this.querySelector<HTMLElement>('.ui-phone-input')

    if (controls) controls.dataset.invalid = String(Boolean(errorMessage))

    const error = this.querySelector<HTMLElement>('.ui-phone-input__error')

    if (error) {
      if (error.textContent !== errorMessage) error.textContent = errorMessage

      error.hidden = !errorMessage

      if (errorMessage) this.numberInput.setAttribute('aria-errormessage', error.id)
      else this.numberInput.removeAttribute('aria-errormessage')

      const descriptions = (this.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean)
      const describedBy = [...descriptions, ...(errorMessage ? [error.id] : [])].join(' ')

      if (describedBy) this.numberInput.setAttribute('aria-describedby', describedBy)
      else this.numberInput.removeAttribute('aria-describedby')
    }
  }

  async #commitWhenLoaded() {
    if (this.#awaitingEngine) return

    this.#awaitingEngine = true

    const engine = await loadLumenPhoneEngine()

    this.#awaitingEngine = false

    if (engine && this.isConnected) this.#commit()
  }

  #showCountry(country: LumenPhoneCountry) {
    const flag = this.querySelector<HTMLImageElement>('[data-slot="country-flag"] img')
    const region = country.regionCode

    this.#flagRegion = region

    if (flag) showLumenPhoneFlag(flag, region, () => this.#flagRegion === region).catch(() => undefined)

    const code = this.querySelector('[data-ui-phone-code]')

    if (code) code.textContent = country.callingCode

    this.#syncCountrySubmission()
  }

  #syncCountrySubmission() {
    if (!this.numberInput || !this.countrySelect) return

    const existing = this.querySelector<HTMLInputElement>('[data-ui-phone-country-value]')

    if (!this.numberInput.readOnly || this.numberInput.disabled) {
      existing?.remove()

      return
    }

    const hidden = existing ?? document.createElement('input')

    hidden.type = 'hidden'

    hidden.dataset.uiPhoneCountryValue = ''

    hidden.name = this.countrySelect.name

    hidden.value = this.countrySelect.value

    if (!existing) this.append(hidden)
  }

  #ensureControls() {
    this.countrySelect = this.querySelector<HTMLSelectElement>('.ui-phone-input__country') ?? undefined

    this.numberInput = this.querySelector<HTMLInputElement>('.ui-phone-input__number') ?? undefined

    if (!this.countrySelect) {
      this.countrySelect = document.createElement('select')

      this.countrySelect.className = 'ui-select ui-phone-input__country'

      this.append(this.countrySelect)
    }

    if (!this.numberInput) {
      this.numberInput = document.createElement('input')

      this.numberInput.className = 'ui-input ui-phone-input__number'

      this.append(this.numberInput)
    }

    if (!this.querySelector('.ui-phone-input')) {
      const controls = document.createElement('div')

      controls.className = 'ui-phone-input ui-input-group'

      controls.dataset.slot = 'phone-input'

      this.prepend(controls)

      controls.append(this.countrySelect, this.numberInput)
    }

    if (!this.countrySelect.parentElement?.classList.contains('ui-phone-input__picker')) {
      const picker = document.createElement('span')

      picker.className = 'ui-phone-input__picker'

      picker.dataset.slot = 'phone-country'

      this.countrySelect.before(picker)

      picker.append(this.countrySelect)

      const selection = document.createElement('span')

      selection.className = 'ui-phone-input__selection'

      selection.setAttribute('aria-hidden', 'true')

      const flag = document.createElement('span')

      flag.className = 'ui-country-flag'

      flag.dataset.slot = 'country-flag'

      const image = document.createElement('img')

      image.alt = ''

      image.width = 24

      image.height = 18

      flag.append(image)

      const code = document.createElement('span')

      code.dataset.uiPhoneCode = ''

      const chevron = document.createElement('span')

      chevron.className = 'ui-phone-input__chevron'

      selection.append(flag, code, chevron)

      picker.prepend(selection)
    }

    if (!this.querySelector('.ui-phone-input__error')) {
      const error = document.createElement('span')

      error.className = 'ui-phone-input__error'

      error.id = createId('phone-error')

      error.setAttribute('role', 'alert')

      error.hidden = true

      this.append(error)
    }

    this.#syncInputAttributes()

    this.#populateCountries()

    this.countrySelect.setAttribute('aria-label', this.getAttribute('country-label') ?? 'Country code')

    this.countrySelect.name = this.getAttribute('country-name') ?? 'country'

    this.numberInput.setAttribute('autocomplete', this.getAttribute('autocomplete') ?? 'tel-national')

    this.numberInput.inputMode = 'tel'

    this.numberInput.name = this.getAttribute('name') ?? 'phone'

    this.numberInput.placeholder = this.getAttribute('placeholder') ?? 'Phone number'

    this.numberInput.type = 'tel'

    if (this.initializedInput !== this.numberInput) {
      this.initializedInput = this.numberInput

      this.numberInput.value = this.getAttribute('value') ?? this.numberInput.value
    }
  }

  #syncInputAttributes() {
    if (!this.numberInput || !this.countrySelect) return

    this.numberInput.disabled = this.hasAttribute('disabled')

    this.numberInput.readOnly = this.hasAttribute('readonly')

    this.numberInput.required = this.hasAttribute('required')

    this.countrySelect.disabled = this.numberInput.disabled || this.numberInput.readOnly

    this.toggleAttribute('data-disabled', this.numberInput.disabled)

    this.toggleAttribute('data-readonly', this.numberInput.readOnly)

    const controls = this.querySelector<HTMLElement>('.ui-phone-input')

    controls?.toggleAttribute('data-disabled', this.numberInput.disabled)

    controls?.toggleAttribute('data-readonly', this.numberInput.readOnly)

    if (controls) controls.dataset.size = this.getAttribute('visual-size') ?? 'default'

    const visualSize = this.getAttribute('visual-size')

    this.numberInput.classList.toggle('ui-input--sm', visualSize === 'sm')

    this.numberInput.classList.toggle('ui-input--lg', visualSize === 'lg')

    this.countrySelect.classList.toggle('ui-select--sm', visualSize === 'sm')

    this.countrySelect.classList.toggle('ui-select--lg', visualSize === 'lg')

    this.numberInput.id = this.getAttribute('input-id') ?? (this.numberInput.id || createId('phone-number'))

    this.numberInput.setAttribute('aria-label', this.getAttribute('number-label') ?? 'Phone number')

    this.countrySelect.setAttribute('aria-label', this.getAttribute('country-label') ?? 'Country code')

    this.countrySelect.name = this.getAttribute('country-name') ?? 'country'

    this.numberInput.name = this.getAttribute('name') ?? 'phone'

    this.numberInput.placeholder = this.getAttribute('placeholder') ?? 'Phone number'

    for (const attribute of ['minlength', 'maxlength', 'pattern', 'autocomplete']) {
      const value = this.getAttribute(attribute)

      if (value === null && attribute === 'autocomplete') this.numberInput.setAttribute(attribute, 'tel-national')
      else if (value === null) this.numberInput.removeAttribute(attribute)
      else this.numberInput.setAttribute(attribute, value)
    }
  }

  get #phoneOptions() {
    const locale = (this.getAttribute('locale') ?? this.lang) || document.documentElement.lang

    return locale ? { locale } : {}
  }

  #populateCountries() {
    if (!this.countrySelect || this.countrySelect.options.length > 0) return

    const countries = getLumenPhoneCountries(this.#phoneOptions)
    const requestedCountry = this.getAttribute('country') ?? 'US'

    for (const country of countries) {
      const option = document.createElement('option')

      option.dataset.region = country.regionCode

      option.textContent = `${country.displayName} (${country.callingCode})`

      option.value = country.regionCode

      option.defaultSelected = country.regionCode === requestedCountry || country.callingCode === requestedCountry

      option.selected = option.defaultSelected

      this.countrySelect.append(option)
    }
  }
}

const lumenPhoneInputElementConfig = {
  baseClassName: 'ui-phone-field',
  observedAttributes: observedAttributeNames,
  tagName: 'lumen-phone-input'
} as const satisfies LumenElementConfig

export const LumenPhoneInputElement: LumenElementConstructor = class extends LumenPhoneInputBehaviorElement {
  static override config = lumenPhoneInputElementConfig
}

/**
 * Registers `lumen-phone-input` with the `lumen-country-flag` and `lumen-phone-number` elements it
 * renders. `defineLumenElements` loads this module when it registers `PhoneInput`, so call this only
 * to have the tags defined before a script sets their properties.
 */
export const defineLumenPhoneElements = (registry?: LumenCustomElementRegistry): void => {
  const targetRegistry = registry ?? (typeof customElements === 'undefined' ? undefined : customElements)

  if (!targetRegistry) return

  for (const element of [LumenPhoneInputElement, LumenCountryFlagElement, LumenPhoneNumberElement]) {
    if (!targetRegistry.get(element.config.tagName)) targetRegistry.define(element.config.tagName, element)
  }
}
