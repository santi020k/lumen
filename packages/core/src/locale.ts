// cspell:words Chargement Aucun résultat erreur survenue Réessayer champ obligatoire Saisissez valeur valide Enregistrement Enregistré Annulé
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

/** Opt-in copy for public component props and announcements; does not install a global locale. */
export const resolveLumenMessages = (locale?: string, overrides: Partial<LumenMessages> = {}): LumenMessages => {
  const language = new Intl.Locale(resolveLumenLocale(locale)).language
  const selected = lumenLocales.find(candidate => candidate === language) ?? 'en'
  const result = { ...messages[selected] }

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
