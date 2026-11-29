/** Platform intents Lumen can build share links for. Brand logos are intentionally not part of the contract. */
export const lumenShareTargets = ['email', 'linkedin', 'x', 'whatsapp', 'bluesky', 'reddit'] as const

export type LumenShareTarget = typeof lumenShareTargets[number]

export interface LumenShareInput {
  url: string
  title?: string | undefined
  text?: string | undefined
}

/** Default English action labels. Pass localized overrides through each adapter's labels option. */
export const lumenShareTargetLabels: Readonly<Record<LumenShareTarget, string>> = {
  bluesky: 'Share on Bluesky',
  email: 'Share by email',
  linkedin: 'Share on LinkedIn',
  reddit: 'Share on Reddit',
  whatsapp: 'Share on WhatsApp',
  x: 'Share on X'
}

export const lumenDefaultShareTargets: readonly LumenShareTarget[] = ['linkedin', 'x', 'email']

const targetSet: ReadonlySet<string> = new Set(lumenShareTargets)

export const isLumenShareTarget = (value: unknown): value is LumenShareTarget => (
  typeof value === 'string' && targetSet.has(value)
)

/** Keeps known targets in their first-seen order and drops duplicates or unknown values. */
export const resolveLumenShareTargets = (
  value: readonly unknown[] | string | null | undefined
): LumenShareTarget[] => {
  if (value === null || value === undefined) return [...lumenDefaultShareTargets]

  const candidates = typeof value === 'string' ? value.split(' ') : value
  const targets = new Set<LumenShareTarget>()

  for (const candidate of candidates) {
    const normalized = typeof candidate === 'string' ? candidate.trim().toLowerCase() : candidate

    if (isLumenShareTarget(normalized)) targets.add(normalized)
  }

  return [...targets]
}

const hasUnsafeUrlCharacter = (value: string): boolean => {
  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)

    if (code <= 32 || code === 127 || code === 92) return true
  }

  return false
}

/**
 * Returns the normalized HTTP(S) URL, or undefined for any other scheme, credentials, control
 * characters, or unparsable input. A base resolves relative paths when the adapter knows the page URL.
 */
export const resolveLumenShareUrl = (value: unknown, base?: string | URL): string | undefined => {
  if (typeof value !== 'string' || value.length === 0 || hasUnsafeUrlCharacter(value)) return undefined

  try {
    const url = base === undefined ? new URL(value) : new URL(value, base)

    if ((url.protocol !== 'https:' && url.protocol !== 'http:') || url.username || url.password) return undefined

    return url.href
  } catch {
    return undefined
  }
}

const isHighSurrogate = (code: number): boolean => code >= 0xD8_00 && code <= 0xDB_FF
const isLowSurrogate = (code: number): boolean => code >= 0xDC_00 && code <= 0xDF_FF

/** Replaces unpaired UTF-16 surrogates so encodeURIComponent cannot throw on untrusted text. */
const toWellFormed = (value: string): string => {
  let output = ''

  for (let index = 0; index < value.length; index++) {
    const code = value.charCodeAt(index)

    if (isHighSurrogate(code)) {
      const next = value.charCodeAt(index + 1)

      if (isLowSurrogate(next)) {
        output += value.slice(index, index + 2)

        index += 1
      } else output += '�'
    } else if (isLowSurrogate(code)) output += '�'
    else output += value.charAt(index)
  }

  return output
}

const encode = (value: string): string => encodeURIComponent(toWellFormed(value))

const optionalText = (value: string | undefined): string | undefined => {
  const trimmed = value?.trim()

  return trimmed ? trimmed : undefined
}

const joinMessage = (message: string | undefined, url: string): string => (
  message ? `${message} ${url}` : url
)

const optionalParameter = (name: string, value: string | undefined): string => (
  value ? `&${name}=${encode(value)}` : ''
)

interface LumenShareParts {
  message: string | undefined
  text: string | undefined
  title: string | undefined
  url: string
}

const shareHrefBuilders: Readonly<Record<LumenShareTarget, (parts: LumenShareParts) => string>> = {
  bluesky: ({ message, url }) => `https://bsky.app/intent/compose?text=${encode(joinMessage(message, url))}`,
  email: ({ text, title, url }) => {
    const subject = title ? `subject=${encode(title)}&` : ''

    return `mailto:?${subject}body=${encode(text ? `${text}\n\n${url}` : url)}`
  },
  linkedin: ({ url }) => `https://www.linkedin.com/sharing/share-offsite/?url=${encode(url)}`,
  reddit: ({ title, url }) => `https://www.reddit.com/submit?url=${encode(url)}${optionalParameter('title', title)}`,
  whatsapp: ({ message, url }) => `https://api.whatsapp.com/send?text=${encode(joinMessage(message, url))}`,
  x: ({ message, url }) => `https://x.com/intent/post?url=${encode(url)}${optionalParameter('text', message)}`
}

/** Builds a platform share intent, or undefined when the shared URL is not a safe HTTP(S) URL. */
export const createLumenShareHref = (target: LumenShareTarget, input: LumenShareInput): string | undefined => {
  const url = resolveLumenShareUrl(input.url)

  if (!url || !isLumenShareTarget(target)) return undefined

  const title = optionalText(input.title)
  const text = optionalText(input.text)

  return shareHrefBuilders[target]({ message: text ?? title, text, title, url })
}

/** Email opens the mail client in place; every web intent opens a new tab. */
export const lumenShareTargetOpensNewTab = (target: LumenShareTarget): boolean => target !== 'email'

export interface LumenShareLink {
  href: string
  label: string
  newTab: boolean
  target: LumenShareTarget
}

/** Blank or whitespace-only labels count as missing, so the action keeps its default name. */
const shareLabel = (value: string | null | undefined, fallback: string): string => (
  typeof value === 'string' && value.trim().length > 0 ? value : fallback
)

/** Resolves targets, labels, and destinations for adapters; unsafe URLs produce no links. */
export const createLumenShareLinks = (
  input: LumenShareInput,
  targets?: readonly unknown[] | string | null,
  labels?: Partial<Record<LumenShareTarget, string | null | undefined>>
): LumenShareLink[] => resolveLumenShareTargets(targets).flatMap(target => {
  const href = createLumenShareHref(target, input)

  if (!href) return []

  return [{
    href,
    label: shareLabel(labels?.[target], lumenShareTargetLabels[target]),
    newTab: lumenShareTargetOpensNewTab(target),
    target
  }]
})

export interface LumenNativeShareNavigator {
  canShare?: (data?: ShareData) => boolean
  share?: (data?: ShareData) => Promise<void>
}

export type LumenNativeShareResult = 'aborted' | 'failed' | 'shared' | 'unsupported'

export const canLumenShareNatively = (navigatorLike: LumenNativeShareNavigator | null | undefined): boolean => (
  typeof navigatorLike?.share === 'function'
)

const isAbortError = (error: unknown): boolean => (
  typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
)

/**
 * Opens the platform share sheet. It never throws: user cancellation resolves to "aborted",
 * unsupported environments or unsafe URLs to "unsupported", and every other rejection to "failed".
 */
export const requestLumenNativeShare = async (
  navigatorLike: LumenNativeShareNavigator | null | undefined,
  input: LumenShareInput
): Promise<LumenNativeShareResult> => {
  const url = resolveLumenShareUrl(input.url)

  if (!url || !navigatorLike || typeof navigatorLike.share !== 'function') return 'unsupported'

  const title = optionalText(input.title)
  const text = optionalText(input.text)

  const data: ShareData = {
    url,
    ...(title === undefined ? {} : { title }),
    ...(text === undefined ? {} : { text })
  }

  try {
    if (typeof navigatorLike.canShare === 'function' && !navigatorLike.canShare(data)) return 'unsupported'

    await navigatorLike.share(data)

    return 'shared'
  } catch (error) {
    return isAbortError(error) ? 'aborted' : 'failed'
  }
}
