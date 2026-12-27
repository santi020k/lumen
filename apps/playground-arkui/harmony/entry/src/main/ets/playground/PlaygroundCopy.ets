// cspell:words Accesibilidad Actívalo Ajustar Ajuste Almacenamiento Apariencia Arrastra Auméntalo Añadiendo Añadir Baja Barrido
// cspell:words Cada Calma Calmada Compara Contadores Corazón Densidad Duración Entrada Esquema Estudios Estándar
// cspell:words Expresiva Favorito Favoritos Fotos Guardando Instantánea Intensidad Lado Lecturas Llenar Marca Movimiento
// cspell:words Neutro Novedades Onda Piloto Predeterminado Promedio Quitar Recientes Reducir Repetir Repite Revelar
// cspell:words Segmentado Superficie Tarjeta Tema Tipografía Toca Tono accesos activado ajustados ajustan ajuste
// cspell:words alrededor aparecen aspecto avatares añadida componente comprobación comprobar contraste corto cualquier demostración
// cspell:words empieza entradas esquema estados estrella están favoritos formas foto fuente gráficos hacer
// cspell:words iconos indica indicador informa instante intensidad interactivas lado lanzar largas lecturas limpio
// cspell:words mantiene moverse movimiento nativos numerados nunca ofrece onda predeterminada prefiere puede rechazada
// cspell:words recientes reducido sigue sobre sólida tarjeta tema tenerlo terminada tipografía usado versiones
// cspell:words vistazo Éxito Órbita
// Host copy for the playground shell. Each locale defines every key; prepare-native.test.mjs checks both.
// The verification page keeps the device checklist's English wording on purpose.

export interface PlaygroundCopy {
  appName: string
  heroKicker: string
  heroSubtitle: string
  heroHintMotion: string
  heroHintStill: string
  releaseMark: string
  back: string
  openSettings: string
  openSearch: string
  pilot: string
  studiosTitle: string
  studiosSubtitle: string
  newTitle: string
  newSubtitle: string
  newFloatingBadge: string
  newSteps: string
  newChangeSummary: string
  shortcutsTitle: string
  favoritesTitle: string
  recentTitle: string
  shortcutsEmpty: string
  catalogTitle: string
  catalogCount: string
  browseAll: string
  dotsTitle: string
  dotsSummary: string
  motionTitle: string
  motionSummary: string
  photosTitle: string
  photosSummary: string
  dataTitle: string
  dataSummary: string
  appearanceTitle: string
  appearanceSummary: string
  reduceMotion: string
  fieldTitle: string
  fieldContent: string
  densityLabel: string
  densityLow: string
  densityMedium: string
  densityHigh: string
  toneLabel: string
  toneBrand: string
  toneAccent: string
  toneNeutral: string
  calmLabel: string
  statusTitle: string
  patternLabel: string
  patternRipple: string
  patternOrbit: string
  patternScan: string
  stateLabel: string
  statePending: string
  stateSuccess: string
  stateError: string
  statusSaving: string
  statusSaved: string
  statusFailed: string
  shapeTitle: string
  shapeNumber: string
  shapeHeart: string
  shapePeople: string
  shapeFavorite: string
  addOne: string
  surfaceTitle: string
  surfacePending: string
  surfaceReady: string
  surfaceError: string
  surfaceCard: string
  motionIntro: string
  intensityLabel: string
  intensityCalm: string
  intensityStandard: string
  intensityExpressive: string
  replay: string
  entranceTitle: string
  entranceCard: string
  entranceBody: string
  duration: string
  reducedNote: string
  dotMotionTitle: string
  photosIntro: string
  comparisonLabel: string
  original: string
  edited: string
  modeLabel: string
  modeReveal: string
  modeBefore: string
  modeAfter: string
  modeSide: string
  fitLabel: string
  fitCover: string
  fitContain: string
  ratioLabel: string
  resetSplit: string
  split: string
  photosEditingNote: string
  moreMedia: string
  loadingImage: string
  imageUnavailable: string
  gaugeLabel: string
  gaugeValue: string
  segmented: string
  chartLabel: string
  addReading: string
  resetData: string
  statLatest: string
  statAverage: string
  statPeak: string
  statReadings: string
  moreCharts: string
  themeLabel: string
  themeDefault: string
  themeDots: string
  schemeLabel: string
  schemeSystem: string
  schemeLight: string
  schemeDark: string
  fontLabel: string
  fontSystem: string
  fontDotsNote: string
  previewTitle: string
  previewBody: string
  loadingDefault: string
  loadingSolid: string
  accessibilityTitle: string
  largeTextNote: string
  contrastNote: string
  motionOn: string
  motionOff: string
  searchLabel: string
  searchPlaceholder: string
  clearSearch: string
  noResultsTitle: string
  noResultsBody: string
  addFavorite: string
  removeFavorite: string
  componentHint: string
  settingsTitle: string
  languageLabel: string
  languageSystem: string
  languageEnglish: string
  languageSpanish: string
  motionSettingNote: string
  clearShortcuts: string
  verificationTitle: string
  verificationSummary: string
  buildTitle: string
  source: string
  dirty: string
  clean: string
  snapshot: string
}

const english: PlaygroundCopy = {
  appName: 'Lumen',
  heroKicker: 'ArkUI playground',
  heroSubtitle: 'Native HarmonyOS components, tuned live.',
  heroHintMotion: 'Tap the field to send a ripple.',
  heroHintStill: 'Motion is reduced. Turn it on in Settings to see the field move.',
  releaseMark: '7.2',
  back: 'Back',
  openSettings: 'Settings',
  openSearch: 'Search components',
  pilot: 'Pilot',
  studiosTitle: 'Studios',
  studiosSubtitle: 'Interactive previews of what Lumen can do',
  newTitle: 'New in 7.2',
  newSubtitle: 'Fresh for ArkUI in this release',
  newFloatingBadge: 'Capped counts on any icon or avatar',
  newSteps: 'Numbered steps that wrap long labels',
  newChangeSummary: 'Before-and-after changes at a glance',
  shortcutsTitle: 'Your shortcuts',
  favoritesTitle: 'Favorites',
  recentTitle: 'Recent',
  shortcutsEmpty: 'Star a component in the catalog to keep it here.',
  catalogTitle: 'Catalog',
  catalogCount: '{value} components',
  browseAll: 'Browse all components',
  dotsTitle: 'Dots',
  dotsSummary: 'Fields, shapes and status in dots',
  motionTitle: 'Motion',
  motionSummary: 'Replay entrances at any intensity',
  photosTitle: 'Photos',
  photosSummary: 'Compare before and after',
  dataTitle: 'Data',
  dataSummary: 'A live gauge and chart',
  appearanceTitle: 'Appearance',
  appearanceSummary: 'Theme, color scheme and type',
  reduceMotion: 'Reduce motion',
  fieldTitle: 'Field',
  fieldContent: 'Content stays readable',
  densityLabel: 'Density',
  densityLow: 'Low',
  densityMedium: 'Medium',
  densityHigh: 'High',
  toneLabel: 'Tone',
  toneBrand: 'Brand',
  toneAccent: 'Accent',
  toneNeutral: 'Neutral',
  calmLabel: 'Quiet around content',
  statusTitle: 'Status',
  patternLabel: 'Pattern',
  patternRipple: 'Ripple',
  patternOrbit: 'Orbit',
  patternScan: 'Scan',
  stateLabel: 'State',
  statePending: 'Pending',
  stateSuccess: 'Success',
  stateError: 'Error',
  statusSaving: 'Saving',
  statusSaved: 'Saved',
  statusFailed: 'Could not save',
  shapeTitle: 'Shape',
  shapeNumber: 'Number',
  shapeHeart: 'Heart',
  shapePeople: '{value} people',
  shapeFavorite: 'Favorite',
  addOne: 'Add one',
  surfaceTitle: 'Surface',
  surfacePending: 'Adding card',
  surfaceReady: 'Card added',
  surfaceError: 'Card declined',
  surfaceCard: 'Card ending in 4242',
  motionIntro: 'Every demo follows the Reduce motion setting.',
  intensityLabel: 'Intensity',
  intensityCalm: 'Calm',
  intensityStandard: 'Standard',
  intensityExpressive: 'Expressive',
  replay: 'Replay',
  entranceTitle: 'Entrance',
  entranceCard: 'Hello from Lumen',
  entranceBody: 'This card enters with the selected intensity.',
  duration: 'Duration: {value} ms',
  reducedNote: 'Motion is reduced, so changes appear at once.',
  dotMotionTitle: 'Dot motion',
  photosIntro: 'Drag the divider or choose a view.',
  comparisonLabel: 'Compare photo versions',
  original: 'Original',
  edited: 'Edited',
  modeLabel: 'View',
  modeReveal: 'Reveal',
  modeBefore: 'Before',
  modeAfter: 'After',
  modeSide: 'Side by side',
  fitLabel: 'Fit',
  fitCover: 'Fill',
  fitContain: 'Fit',
  ratioLabel: 'Aspect ratio',
  resetSplit: 'Reset divider',
  split: 'Divider at {value}%',
  photosEditingNote: 'Photo adjustments ship in SwiftUI and Compose. ArkUI offers comparison.',
  moreMedia: 'More media components',
  loadingImage: 'Loading image',
  imageUnavailable: 'Image unavailable',
  gaugeLabel: 'Storage used',
  gaugeValue: 'Value',
  segmented: 'Segmented',
  chartLabel: 'Recent readings',
  addReading: 'Add reading',
  resetData: 'Reset',
  statLatest: 'Latest',
  statAverage: 'Average',
  statPeak: 'Peak',
  statReadings: '{value} readings',
  moreCharts: 'More charts',
  themeLabel: 'Theme',
  themeDefault: 'Default',
  themeDots: 'Dots',
  schemeLabel: 'Color scheme',
  schemeSystem: 'System',
  schemeLight: 'Light',
  schemeDark: 'Dark',
  fontLabel: 'Font family',
  fontSystem: 'System',
  fontDotsNote: 'The Dots theme uses Geist.',
  previewTitle: 'Preview',
  previewBody: 'Body text keeps its contrast in light and dark.',
  loadingDefault: 'Default loading',
  loadingSolid: 'Solid loading',
  accessibilityTitle: 'Accessibility',
  largeTextNote: 'Text follows the system font size. Raise it to check that labels wrap.',
  contrastNote: 'Status is never shown by color alone.',
  motionOn: 'Motion is on',
  motionOff: 'Motion is reduced',
  searchLabel: 'Search components',
  searchPlaceholder: 'Button, chart, dots',
  clearSearch: 'Clear search',
  noResultsTitle: 'No components match',
  noResultsBody: 'Try a shorter name.',
  addFavorite: 'Add {value} to favorites',
  removeFavorite: 'Remove {value} from favorites',
  componentHint: 'Switch examples with the picker below.',
  settingsTitle: 'Settings',
  languageLabel: 'Language',
  languageSystem: 'System',
  languageEnglish: 'English',
  languageSpanish: 'Español',
  motionSettingNote: 'HarmonyOS API 12 has no reduced-motion query, so motion starts reduced.',
  clearShortcuts: 'Clear favorites and recent items',
  verificationTitle: 'Verification',
  verificationSummary: 'Controls for the device checklist',
  buildTitle: 'Build',
  source: 'Source: {value}',
  dirty: 'Includes uncommitted changes',
  clean: 'Clean source checkout',
  snapshot: 'Snapshot: {value}'
}

const spanish: PlaygroundCopy = {
  appName: 'Lumen',
  heroKicker: 'Playground de ArkUI',
  heroSubtitle: 'Componentes nativos de HarmonyOS, ajustados en vivo.',
  heroHintMotion: 'Toca el campo para lanzar una onda.',
  heroHintStill: 'El movimiento está reducido. Actívalo en Ajustes para ver el campo moverse.',
  releaseMark: '7.2',
  back: 'Atrás',
  openSettings: 'Ajustes',
  openSearch: 'Buscar componentes',
  pilot: 'Piloto',
  studiosTitle: 'Estudios',
  studiosSubtitle: 'Vistas interactivas de lo que Lumen puede hacer',
  newTitle: 'Novedades de 7.2',
  newSubtitle: 'Nuevo para ArkUI en esta versión',
  newFloatingBadge: 'Contadores con tope sobre iconos o avatares',
  newSteps: 'Pasos numerados que ajustan etiquetas largas',
  newChangeSummary: 'Cambios de antes y después de un vistazo',
  shortcutsTitle: 'Tus accesos',
  favoritesTitle: 'Favoritos',
  recentTitle: 'Recientes',
  shortcutsEmpty: 'Marca un componente del catálogo con una estrella para tenerlo aquí.',
  catalogTitle: 'Catálogo',
  catalogCount: '{value} componentes',
  browseAll: 'Ver todos los componentes',
  dotsTitle: 'Puntos',
  dotsSummary: 'Campos, formas y estados con puntos',
  motionTitle: 'Movimiento',
  motionSummary: 'Repite entradas con cualquier intensidad',
  photosTitle: 'Fotos',
  photosSummary: 'Compara el antes y el después',
  dataTitle: 'Datos',
  dataSummary: 'Un indicador y un gráfico en vivo',
  appearanceTitle: 'Apariencia',
  appearanceSummary: 'Tema, esquema de color y tipografía',
  reduceMotion: 'Reducir movimiento',
  fieldTitle: 'Campo',
  fieldContent: 'El contenido sigue legible',
  densityLabel: 'Densidad',
  densityLow: 'Baja',
  densityMedium: 'Media',
  densityHigh: 'Alta',
  toneLabel: 'Tono',
  toneBrand: 'Marca',
  toneAccent: 'Acento',
  toneNeutral: 'Neutro',
  calmLabel: 'Calma alrededor del contenido',
  statusTitle: 'Estado',
  patternLabel: 'Patrón',
  patternRipple: 'Onda',
  patternOrbit: 'Órbita',
  patternScan: 'Barrido',
  stateLabel: 'Estado',
  statePending: 'Pendiente',
  stateSuccess: 'Éxito',
  stateError: 'Error',
  statusSaving: 'Guardando',
  statusSaved: 'Guardado',
  statusFailed: 'No se pudo guardar',
  shapeTitle: 'Forma',
  shapeNumber: 'Número',
  shapeHeart: 'Corazón',
  shapePeople: '{value} personas',
  shapeFavorite: 'Favorito',
  addOne: 'Añadir uno',
  surfaceTitle: 'Superficie',
  surfacePending: 'Añadiendo tarjeta',
  surfaceReady: 'Tarjeta añadida',
  surfaceError: 'Tarjeta rechazada',
  surfaceCard: 'Tarjeta terminada en 4242',
  motionIntro: 'Cada demostración sigue el ajuste Reducir movimiento.',
  intensityLabel: 'Intensidad',
  intensityCalm: 'Calmada',
  intensityStandard: 'Estándar',
  intensityExpressive: 'Expresiva',
  replay: 'Repetir',
  entranceTitle: 'Entrada',
  entranceCard: 'Hola desde Lumen',
  entranceBody: 'Esta tarjeta entra con la intensidad elegida.',
  duration: 'Duración: {value} ms',
  reducedNote: 'El movimiento está reducido, así que los cambios aparecen al instante.',
  dotMotionTitle: 'Movimiento de puntos',
  photosIntro: 'Arrastra el divisor o elige una vista.',
  comparisonLabel: 'Comparar versiones de la foto',
  original: 'Original',
  edited: 'Editada',
  modeLabel: 'Vista',
  modeReveal: 'Revelar',
  modeBefore: 'Antes',
  modeAfter: 'Después',
  modeSide: 'Lado a lado',
  fitLabel: 'Ajuste',
  fitCover: 'Llenar',
  fitContain: 'Ajustar',
  ratioLabel: 'Relación de aspecto',
  resetSplit: 'Restablecer divisor',
  split: 'Divisor al {value} %',
  photosEditingNote: 'Los ajustes de foto están en SwiftUI y Compose. ArkUI ofrece la comparación.',
  moreMedia: 'Más componentes multimedia',
  loadingImage: 'Cargando imagen',
  imageUnavailable: 'Imagen no disponible',
  gaugeLabel: 'Almacenamiento usado',
  gaugeValue: 'Valor',
  segmented: 'Segmentado',
  chartLabel: 'Lecturas recientes',
  addReading: 'Añadir lectura',
  resetData: 'Restablecer',
  statLatest: 'Última',
  statAverage: 'Promedio',
  statPeak: 'Máximo',
  statReadings: '{value} lecturas',
  moreCharts: 'Más gráficos',
  themeLabel: 'Tema',
  themeDefault: 'Predeterminado',
  themeDots: 'Puntos',
  schemeLabel: 'Esquema de color',
  schemeSystem: 'Sistema',
  schemeLight: 'Claro',
  schemeDark: 'Oscuro',
  fontLabel: 'Tipografía',
  fontSystem: 'Sistema',
  fontDotsNote: 'El tema Puntos usa Geist.',
  previewTitle: 'Vista previa',
  previewBody: 'El texto mantiene su contraste en claro y oscuro.',
  loadingDefault: 'Carga predeterminada',
  loadingSolid: 'Carga sólida',
  accessibilityTitle: 'Accesibilidad',
  largeTextNote: 'El texto sigue el tamaño de fuente del sistema. Auméntalo para comprobar que las etiquetas se ajustan.',
  contrastNote: 'El estado nunca se indica solo con color.',
  motionOn: 'El movimiento está activado',
  motionOff: 'El movimiento está reducido',
  searchLabel: 'Buscar componentes',
  searchPlaceholder: 'Botón, gráfico, puntos',
  clearSearch: 'Borrar búsqueda',
  noResultsTitle: 'Ningún componente coincide',
  noResultsBody: 'Prueba con un nombre más corto.',
  addFavorite: 'Añadir {value} a favoritos',
  removeFavorite: 'Quitar {value} de favoritos',
  componentHint: 'Cambia de ejemplo con el selector de abajo.',
  settingsTitle: 'Ajustes',
  languageLabel: 'Idioma',
  languageSystem: 'Sistema',
  languageEnglish: 'English',
  languageSpanish: 'Español',
  motionSettingNote: 'HarmonyOS API 12 no informa si se prefiere menos movimiento, así que empieza reducido.',
  clearShortcuts: 'Borrar favoritos y recientes',
  verificationTitle: 'Verificación',
  verificationSummary: 'Controles de la lista de comprobación en dispositivo',
  buildTitle: 'Compilación',
  source: 'Origen: {value}',
  dirty: 'Incluye cambios sin confirmar',
  clean: 'Código fuente limpio',
  snapshot: 'Instantánea: {value}'
}

/** 'system' follows the device language; anything other than Spanish falls back to English. */
export const resolvePlaygroundLanguage = (preference: string, systemLanguage: string): string => {
  const language = preference === 'en' || preference === 'es' ? preference : systemLanguage.toLowerCase()

  return language === 'es' || language.startsWith('es-') || language.startsWith('es_') ? 'es' : 'en'
}

export const playgroundCopy = (language: string): PlaygroundCopy => language === 'es' ? spanish : english

/** Replaces the single `{value}` placeholder; copy never needs more than one. */
export const fillCopy = (template: string, value: string | number): string => {
  const marker = template.indexOf('{value}')

  return marker < 0 ? template : template.slice(0, marker) + `${value}` + template.slice(marker + 7)
}
