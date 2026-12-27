import type { LumenIconGraphic } from '@santi020k/lumen-react-native'
import { LumenChartLineIconGraphic } from '@santi020k/lumen-react-native/icons/chart-line'
import { LumenCircleDotIconGraphic } from '@santi020k/lumen-react-native/icons/circle-dot'
import { LumenImageIconGraphic } from '@santi020k/lumen-react-native/icons/image'
import { LumenPaletteIconGraphic } from '@santi020k/lumen-react-native/icons/palette'
import { LumenSparklesIconGraphic } from '@santi020k/lumen-react-native/icons/sparkles'

import type { StudioPage } from './studio-model'

/** One icon per studio, shared by the Home cards and each studio's page header. */
export const studioIcons: Record<StudioPage, LumenIconGraphic> = {
  appearance: LumenPaletteIconGraphic,
  data: LumenChartLineIconGraphic,
  dots: LumenCircleDotIconGraphic,
  motion: LumenSparklesIconGraphic,
  photos: LumenImageIconGraphic
}
