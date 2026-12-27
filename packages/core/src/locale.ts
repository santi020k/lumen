// cspell:words Chargement Aucun résultat erreur survenue Réessayer champ obligatoire Saisissez valeur valide Enregistrement Enregistré Annulé correo electrónico incrementos Choisissez ultérieure adresse exemple antérieure moins Utilisez Escolha depois mais pelo endereço
// cspell:words Carregando Nenhum resultado Ocorreu erro Tentar novamente Este campo obrigatório Insira valor válido Salvando Salvo Cancelado
// cspell:words Cargando resultados produjo error Reintentar Este campo obligatorio Introduce valor válido Guardando Guardado Cancelado
// cspell:words جارٍ التحميل توجد نتائج حدث خطأ إعادة المحاولة هذا الحقل مطلوب أدخل قيمة صالحة الحفظ تم الإلغاء
export const lumenLocales = ['en', 'es', 'fr', 'pt', 'ar'] as const
export type LumenLocale = (typeof lumenLocales)[number]

export interface LumenMessages {
  loading: string
  empty: string
  error: string
  retry: string
  required: string
  invalid: string
  saving: string
  saved: string
  cancelled: string
}

const messages: Record<LumenLocale, Readonly<LumenMessages>> = {
  en: {
    loading: 'Loading…',
    empty: 'No results',
    error: 'Something went wrong',
    retry: 'Try again',
    required: 'This field is required.',
    invalid: 'Enter a valid value.',
    saving: 'Saving…',
    saved: 'Saved',
    cancelled: 'Cancelled'
  },
  es: {
    loading: 'Cargando…',
    empty: 'Sin resultados',
    error: 'Se produjo un error',
    retry: 'Reintentar',
    required: 'Este campo es obligatorio.',
    invalid: 'Introduce un valor válido.',
    saving: 'Guardando…',
    saved: 'Guardado',
    cancelled: 'Cancelado'
  },
  fr: {
    loading: 'Chargement…',
    empty: 'Aucun résultat',
    error: 'Une erreur est survenue',
    retry: 'Réessayer',
    required: 'Ce champ est obligatoire.',
    invalid: 'Saisissez une valeur valide.',
    saving: 'Enregistrement…',
    saved: 'Enregistré',
    cancelled: 'Annulé'
  },
  pt: {
    loading: 'Carregando…',
    empty: 'Nenhum resultado',
    error: 'Ocorreu um erro',
    retry: 'Tentar novamente',
    required: 'Este campo é obrigatório.',
    invalid: 'Insira um valor válido.',
    saving: 'Salvando…',
    saved: 'Salvo',
    cancelled: 'Cancelado'
  },
  ar: {
    loading: 'جارٍ التحميل…',
    empty: 'لا توجد نتائج',
    error: 'حدث خطأ',
    retry: 'إعادة المحاولة',
    required: 'هذا الحقل مطلوب.',
    invalid: 'أدخل قيمة صالحة.',
    saving: 'جارٍ الحفظ…',
    saved: 'تم الحفظ',
    cancelled: 'تم الإلغاء'
  }
}

/**
 * What a form says when a value breaks a native constraint. `{min}`, `{max}`, `{minlength}`,
 * `{maxlength}` and `{step}` stand for the control's own attributes, written for the page's language.
 */
export interface LumenValidationMessages {
  /** The browser couldn't read the value, such as letters in a number. */
  badInput: string
  /** A date or time before its `min`. */
  earliest: string
  email: string
  /** A date or time after its `max`. */
  latest: string
  max: string
  min: string
  pattern: string
  required: string
  step: string
  tooLong: string
  tooShort: string
  url: string
}

const constraintMessages: Record<
  LumenLocale,
  Readonly<Omit<LumenValidationMessages, 'badInput' | 'pattern' | 'required'>>
> = {
  en: {
    earliest: 'Choose {min} or later.',
    email: 'Enter an email address, such as name@example.com.',
    latest: 'Choose {max} or earlier.',
    max: 'Enter {max} or less.',
    min: 'Enter {min} or more.',
    step: 'Use increments of {step}.',
    tooLong: 'Enter no more than {maxlength} characters.',
    tooShort: 'Enter at least {minlength} characters.',
    url: 'Enter a web address, such as https://example.com.'
  },
  es: {
    earliest: 'Elige {min} o después.',
    email: 'Introduce un correo electrónico, como nombre@example.com.',
    latest: 'Elige {max} o antes.',
    max: 'Introduce {max} o menos.',
    min: 'Introduce {min} o más.',
    step: 'Usa incrementos de {step}.',
    tooLong: 'Introduce como máximo {maxlength} caracteres.',
    tooShort: 'Introduce al menos {minlength} caracteres.',
    url: 'Introduce una dirección web, como https://example.com.'
  },
  fr: {
    earliest: 'Choisissez {min} ou une valeur ultérieure.',
    email: 'Saisissez une adresse e-mail, par exemple nom@example.com.',
    latest: 'Choisissez {max} ou une valeur antérieure.',
    max: 'Saisissez {max} ou moins.',
    min: 'Saisissez {min} ou plus.',
    step: 'Utilisez des incréments de {step}.',
    tooLong: 'Saisissez {maxlength} caractères au maximum.',
    tooShort: 'Saisissez au moins {minlength} caractères.',
    url: 'Saisissez une adresse web, par exemple https://example.com.'
  },
  pt: {
    earliest: 'Escolha {min} ou depois.',
    email: 'Insira um e-mail, como nome@example.com.',
    latest: 'Escolha {max} ou antes.',
    max: 'Insira {max} ou menos.',
    min: 'Insira {min} ou mais.',
    step: 'Use incrementos de {step}.',
    tooLong: 'Insira no máximo {maxlength} caracteres.',
    tooShort: 'Insira pelo menos {minlength} caracteres.',
    url: 'Insira um endereço da web, como https://example.com.'
  },
  ar: {
    earliest: 'اختر {min} أو بعد ذلك.',
    email: 'أدخل بريدًا إلكترونيًا، مثل name@example.com.',
    latest: 'اختر {max} أو قبل ذلك.',
    max: 'أدخل {max} أو أقل.',
    min: 'أدخل {min} أو أكثر.',
    step: 'استخدم زيادات مقدارها {step}.',
    tooLong: 'الحد الأقصى لعدد الأحرف هو {maxlength}.',
    tooShort: 'الحد الأدنى لعدد الأحرف هو {minlength}.',
    url: 'أدخل عنوان ويب، مثل https://example.com.'
  }
}

export const resolveLumenLocale = (locale?: string): string => {
  const documentLocale = typeof document === 'undefined' ? undefined : document.documentElement.lang
  const browserLocale = typeof navigator === 'undefined' ? undefined : navigator.language
  const requested = locale || documentLocale || browserLocale || 'en'

  try {
    return new Intl.Locale(requested).toString()
  } catch {
    return 'en'
  }
}

const selectLocale = (locale?: string): LumenLocale => {
  const { language } = new Intl.Locale(resolveLumenLocale(locale))

  return lumenLocales.find(candidate => candidate === language) ?? 'en'
}

/** Opt-in copy for public component props and announcements; does not install a global locale. */
export const resolveLumenMessages = (locale?: string, overrides: Partial<LumenMessages> = {}): LumenMessages => {
  const result = { ...messages[selectLocale(locale)] }

  for (const key of [
    'loading',
    'empty',
    'error',
    'retry',
    'required',
    'invalid',
    'saving',
    'saved',
    'cancelled'
  ] as const) {
    const value = overrides[key]

    if (typeof value === 'string' && value.trim()) result[key] = value
  }

  return result
}

/**
 * Opt-in messages for native constraints, for `Form messages`. Without them a form shows the
 * browser's text, which follows the browser's language instead of the page's.
 */
export const resolveLumenValidationMessages = (
  locale?: string,
  overrides: Partial<LumenValidationMessages> = {}
): LumenValidationMessages => {
  const selected = selectLocale(locale)
  const { invalid, required } = messages[selected]
  const result: LumenValidationMessages = {
    ...constraintMessages[selected],
    badInput: invalid,
    pattern: invalid,
    required
  }

  for (const key of [
    'badInput',
    'earliest',
    'email',
    'latest',
    'max',
    'min',
    'pattern',
    'required',
    'step',
    'tooLong',
    'tooShort',
    'url'
  ] as const) {
    const value = overrides[key]

    if (typeof value === 'string' && value.trim()) result[key] = value
  }

  return result
}
