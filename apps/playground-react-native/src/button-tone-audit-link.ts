export type ButtonToneAuditState = 'ready' | 'disabled' | 'loading'

export const readButtonToneAuditLink = (value: string): ButtonToneAuditState | null => {
  try {
    const url = new URL(value)

    if (!url.pathname.endsWith('/button-tone-audit')) return null

    const state = url.searchParams.get('state')

    return state === 'disabled' || state === 'loading' ? state : 'ready'
  } catch {
    return null
  }
}
