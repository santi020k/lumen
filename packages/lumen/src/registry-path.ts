const windowsDeviceNames = new Set([
  'aux',
  'con',
  'conin$',
  'conout$',
  'nul',
  'prn',
  ...Array.from('123456789¹²³', digit => `com${digit}`),
  ...Array.from('123456789¹²³', digit => `lpt${digit}`)
])

// Files written here run code, through Git hooks and config or installed packages, without a
// change that `git diff` shows. Registry files never target them, at any depth.
const reservedDirectoryNames = new Set(['.git', 'node_modules'])

// Windows 8.3 short names of the reserved directories, such as GIT~1 and NODE_M~1.
const reservedShortNamePrefixes = ['git~', 'node_m~'] as const

// HFS+ skips these zero-width and direction code points when it compares names.
const isHfsSkippedCodePoint = (codePoint: number): boolean =>
  (codePoint >= 0x200c && codePoint <= 0x200f) ||
  (codePoint >= 0x202a && codePoint <= 0x202e) ||
  (codePoint >= 0x206a && codePoint <= 0x206f) ||
  codePoint === 0xfeff

const isAsciiDigits = (value: string): boolean => {
  if (!value) return false

  for (const character of value) {
    if (character < '0' || character > '9') return false
  }

  return true
}

// Folds a segment, in linear time, the way case-insensitive Windows and macOS volumes compare names.
const comparableSegment = (segment: string): string => {
  let folded = ''

  for (const character of segment.normalize('NFKC')) {
    if (!isHfsSkippedCodePoint(character.codePointAt(0) ?? 0)) folded += character
  }

  let end = folded.length

  // Windows drops trailing dots and spaces, so ".git." and ".git " open ".git".
  while (end > 0 && (folded.charAt(end - 1) === '.' || folded.charAt(end - 1) === ' ')) end -= 1

  // Upper then lower case also folds U+0131 and U+017F, which those volumes match to I and S.
  return folded.slice(0, end).toUpperCase().toLowerCase()
}

const isReservedSegment = (segment: string): boolean => {
  const name = comparableSegment(segment)

  return (
    reservedDirectoryNames.has(name) ||
    reservedShortNamePrefixes.some(prefix => name.startsWith(prefix) && isAsciiDigits(name.slice(prefix.length)))
  )
}

const isPortableSegment = (segment: string): boolean => {
  if (!segment || segment.endsWith('.') || segment.endsWith(' ')) return false

  const [stem] = segment.split('.', 1)

  return !windowsDeviceNames.has((stem ?? '').trimEnd().toLowerCase())
}

// Husky 9 sets core.hooksPath to `.husky/_`, which ignores its own files, so a hook written there
// runs on the next commit without showing in `git status`. HUSKY~1 is its 8.3 short name.
const isHuskyDirectory = (segment: string): boolean => {
  const name = comparableSegment(segment)

  return name === '.husky' || (name.startsWith('husky~') && isAsciiDigits(name.slice('husky~'.length)))
}

const isReservedRegistryFilePath = (path: string): boolean => {
  const segments = path.split('/')

  return segments.some(
    (segment, index) =>
      isReservedSegment(segment) ||
      (index > 0 && comparableSegment(segment) === '_' && isHuskyDirectory(segments[index - 1] ?? ''))
  )
}

export const isSafeRegistryFilePath = (path: string): boolean => {
  // Reject drive prefixes, alternate data streams, device aliases and control characters on every host.
  if (/[<>:"|?*\\]/u.test(path)) return false

  for (const character of path) {
    if (character.charCodeAt(0) < 32) return false
  }

  return path.split('/').every(isPortableSegment) && !isReservedRegistryFilePath(path)
}

export const assertSafeRegistryFilePath = (path: string): void => {
  if (isSafeRegistryFilePath(path)) return

  const reason = isReservedRegistryFilePath(path)
    ? '. Registry files cannot be written inside .git, node_modules or .husky/_.'
    : ''

  throw new Error(`Unsafe Lumen registry file path: ${JSON.stringify(path)}${reason}`)
}
