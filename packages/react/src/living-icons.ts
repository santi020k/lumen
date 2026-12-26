// Artwork for each Living Icon preset, for the static `Icon` from `@santi020k/lumen-react/icons`.
// Each preset is its own export, so a bundle keeps only the presets it uses.

import type { LumenIconData } from '@santi020k/lumen-core'
import {
  ArrowDown,
  Bookmark,
  Check,
  Circle,
  CircleCheck,
  Copy,
  Download,
  LoaderCircle,
  Mic,
  MicAudioLines,
  Pause,
  Play
} from '@santi020k/lumen-core/icon-data'

/** `<Icon living="bookmark" livingIcons={bookmarkLivingIcons} />` */
export const bookmarkLivingIcons: readonly LumenIconData[] = [Bookmark]

/** `<Icon living="copy" livingIcons={copyLivingIcons} />` */
export const copyLivingIcons: readonly LumenIconData[] = [Copy, Check]

/** `<Icon living="download" livingIcons={downloadLivingIcons} />` */
export const downloadLivingIcons: readonly LumenIconData[] = [Download, ArrowDown, Circle, CircleCheck]

/** `<Icon living="microphone" livingIcons={microphoneLivingIcons} />` */
export const microphoneLivingIcons: readonly LumenIconData[] = [Mic, MicAudioLines, LoaderCircle]

/** `<Icon living="play" livingIcons={playLivingIcons} />` */
export const playLivingIcons: readonly LumenIconData[] = [Play, Pause]
