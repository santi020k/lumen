// Keep these expressions compatible with both JavaScript and Grit's Rust regex engine.
const quote = String.raw`[\x22'\x60]`
const word = String.raw`[^\s\x22'\x60\x24{}]+`
const space = String.raw`(?:\s+${word})*`
const modifier = String.raw`(?:[\w-]+:)*!?`
const classes = utility => {
  const list = String.raw`${quote}\s*(?:${word}\s+)*${modifier}${utility}!?${space}\s*${quote}`
  return String.raw`^class(?:Name|:list)?\s*=\s*(?:\{\s*)?(?:${list}|\[\s*(?:${quote}[^\x22'\x60]*${quote}\s*,\s*)*${list}(?:\s*,\s*${quote}[^\x22'\x60]*${quote})*\s*,?\s*\])(?:\s*\})?$`
}
const palette =
  '(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)'
const color = '(?:bg|text|border|ring|outline|fill|stroke)'
const motion = String.raw`(?:[1-9][0-9]*(?:\.[0-9]+)?|0?\.[1-9][0-9]*)(?:ms|s)|ease(?:-in-out|-in|-out)?|cubic-bezier\([0-9.,\s-]+\)`
const attr = String.raw`(?:\s+(?:class(?:Name)?|type|variant|size|id|role|name|color|width|height|strokeWidth|focusable|aria-hidden|data-testid)\s*=\s*${quote}[^\x22'\x60]*${quote})*`

export const patterns = {
  'prefer-responsive-tokens': {
    pattern: classes(String.raw`(?:min|max)-\[(?:(?:640|768|1024|1280|1536)px|(?:40|48|64|80|96)rem)\]:[\w-]+`),
    message:
      'Prefer a named responsive variant when your Tailwind theme uses the default scale, for example md: for min-[768px]:.'
  },
  'prefer-token-classes': {
    pattern: classes(
      String.raw`(?:${color}-\[#(?:[a-fA-F0-9]{3,4}|[a-fA-F0-9]{6}|[a-fA-F0-9]{8})\]|(?:[pm](?:x|y|t|r|b|l)?|gap(?:-[xy])?|rounded(?:-(?:t|r|b|l))?)-\[(?:[1-9][0-9]*(?:\.[0-9]+)?|0?\.[1-9][0-9]*)(?:px|rem)\])`
    ),
    message: 'Use a Lumen theme utility or a token such as p-[var(--ui-space-lg)] instead of an arbitrary literal.'
  },
  'prefer-semantic-colors': {
    pattern: classes(String.raw`${color}-(?:white|black|${palette}-(?:50|[1-9]00|950))(?:/[0-9]+)?`),
    message: 'Choose a semantic color such as bg-surface, text-ink or border-line with the Lumen Tailwind theme.'
  },
  'prefer-variants': {
    pattern: String.raw`^class(?:Name|:list)?\s*=\s*${quote}rounded-full${quote}$`,
    message: 'Use the Lumen Button shape prop with the pill value for rounded ends.'
  },
  'prefer-motion-tokens': {
    pattern: String.raw`^style\s*=\s*(?:\{\s*)?(?:\{\s*(?:transition|animation)(?:Duration|Delay|TimingFunction)?\s*:\s*${quote}(?:[\w-]+\s+)?(?:${motion})(?:\s+ease[\w-]*)?${quote}\s*,?\s*\}|${quote}\s*(?:transition|animation)(?:-duration|-delay|-timing-function)?\s*:\s*(?:[\w-]+\s+)?(?:${motion})(?:\s+ease[\w-]*)?\s*;?\s*${quote})(?:\s*\})?$`,
    message: 'Use Lumen motion tokens such as var(--ui-duration) and var(--ui-ease).'
  },
  'require-accessible-name': {
    pattern: String.raw`^<(?:Button|button)${attr}\s*>\s*<(?:Icon|[A-Z]\w*Icon|svg)${attr}\s*/>\s*</(?:Button|button)>$`,
    message: 'Give this icon-only button a visible label, aria-label or aria-labelledby.'
  },
  'no-internal-selectors': {
    pattern: String.raw`^(?:document|[a-zA-Z_]\w*)\.(?:querySelector(?:All)?|closest|matches)\(\s*${quote}\.ui-[a-z0-9-]+__[a-z0-9_-]+${quote}\s*\)$`,
    message: 'Use a documented data-slot or a class you own instead of an internal Lumen selector.'
  }
}

export const duplicateMessage = 'Import this Lumen stylesheet only once.'
export const stylesheet = String.raw`@santi020k/lumen(?:-astro|-core|-react|-elements)?/[\w/-]+[.]css`
