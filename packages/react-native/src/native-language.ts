export const nativeLanguage = (locale?: string): 'en' | 'es' =>
  locale?.split(/[-_]/u, 1)[0]?.toLowerCase() === 'es' ? 'es' : 'en'
