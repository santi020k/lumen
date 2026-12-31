import { resourceManager } from '@kit.LocalizationKit'

// Host copy for the playground shell. Every value lives in entry/src/main/resources/*/element/string.json
// (base and en_US hold English, es_ES Spanish, zh_CN Simplified Chinese) and is read through $r so the
// resource compiler rejects a missing key. The verification page keeps the device checklist's English
// wording on purpose.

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
  languageChinese: string
  motionSettingNote: string
  clearShortcuts: string
  verificationTitle: string
  verificationSummary: string
  buildTitle: string
  source: string
  dirty: string
  clean: string
  snapshot: string
  categoriesTitle: string
  categoriesSubtitle: string
  categoryLabel: string
  categoryAll: string
  categoryFoundations: string
  categoryActions: string
  categoryForms: string
  categoryFeedback: string
  categoryData: string
  categoryAi: string
  categoryNavigation: string
  categoryOther: string
  exampleTitle: string
  customizeTitle: string
  customizeSubtitle: string
  customizeOpen: string
  customLabel: string
  intentLabel: string
  intentPrimary: string
  intentSecondary: string
  intentQuiet: string
  intentSuccess: string
  intentDanger: string
  sizeLabel: string
  sizeSmall: string
  sizeMedium: string
  sizeLarge: string
  disabledToggle: string
  loadingToggle: string
  pressCount: string
  aboutTitle: string
  localData: string
  documentationLink: string
  supportLink: string
  privacyLink: string
  browserUnavailable: string
  exampleSource: string
  expandedLabel: string
  collapsedLabel: string
  sourceUnavailable: string
  codeTitle: string
  codeSubtitle: string
  copyCode: string
  codeCopied: string
  codeCopyFailed: string
}

type Lookup = (resource: Resource) => string

const resolveCopy = (t: Lookup): PlaygroundCopy => {
  return {
    appName: t($r('app.string.appName')),
    heroKicker: t($r('app.string.heroKicker')),
    heroSubtitle: t($r('app.string.heroSubtitle')),
    heroHintMotion: t($r('app.string.heroHintMotion')),
    heroHintStill: t($r('app.string.heroHintStill')),
    releaseMark: t($r('app.string.releaseMark')),
    back: t($r('app.string.back')),
    openSettings: t($r('app.string.openSettings')),
    openSearch: t($r('app.string.openSearch')),
    pilot: t($r('app.string.pilot')),
    studiosTitle: t($r('app.string.studiosTitle')),
    studiosSubtitle: t($r('app.string.studiosSubtitle')),
    newTitle: t($r('app.string.newTitle')),
    newSubtitle: t($r('app.string.newSubtitle')),
    newFloatingBadge: t($r('app.string.newFloatingBadge')),
    newSteps: t($r('app.string.newSteps')),
    newChangeSummary: t($r('app.string.newChangeSummary')),
    shortcutsTitle: t($r('app.string.shortcutsTitle')),
    favoritesTitle: t($r('app.string.favoritesTitle')),
    recentTitle: t($r('app.string.recentTitle')),
    shortcutsEmpty: t($r('app.string.shortcutsEmpty')),
    catalogTitle: t($r('app.string.catalogTitle')),
    catalogCount: t($r('app.string.catalogCount')),
    browseAll: t($r('app.string.browseAll')),
    dotsTitle: t($r('app.string.dotsTitle')),
    dotsSummary: t($r('app.string.dotsSummary')),
    motionTitle: t($r('app.string.motionTitle')),
    motionSummary: t($r('app.string.motionSummary')),
    photosTitle: t($r('app.string.photosTitle')),
    photosSummary: t($r('app.string.photosSummary')),
    dataTitle: t($r('app.string.dataTitle')),
    dataSummary: t($r('app.string.dataSummary')),
    appearanceTitle: t($r('app.string.appearanceTitle')),
    appearanceSummary: t($r('app.string.appearanceSummary')),
    reduceMotion: t($r('app.string.reduceMotion')),
    fieldTitle: t($r('app.string.fieldTitle')),
    fieldContent: t($r('app.string.fieldContent')),
    densityLabel: t($r('app.string.densityLabel')),
    densityLow: t($r('app.string.densityLow')),
    densityMedium: t($r('app.string.densityMedium')),
    densityHigh: t($r('app.string.densityHigh')),
    toneLabel: t($r('app.string.toneLabel')),
    toneBrand: t($r('app.string.toneBrand')),
    toneAccent: t($r('app.string.toneAccent')),
    toneNeutral: t($r('app.string.toneNeutral')),
    calmLabel: t($r('app.string.calmLabel')),
    statusTitle: t($r('app.string.statusTitle')),
    patternLabel: t($r('app.string.patternLabel')),
    patternRipple: t($r('app.string.patternRipple')),
    patternOrbit: t($r('app.string.patternOrbit')),
    patternScan: t($r('app.string.patternScan')),
    stateLabel: t($r('app.string.stateLabel')),
    statePending: t($r('app.string.statePending')),
    stateSuccess: t($r('app.string.stateSuccess')),
    stateError: t($r('app.string.stateError')),
    statusSaving: t($r('app.string.statusSaving')),
    statusSaved: t($r('app.string.statusSaved')),
    statusFailed: t($r('app.string.statusFailed')),
    shapeTitle: t($r('app.string.shapeTitle')),
    shapeNumber: t($r('app.string.shapeNumber')),
    shapeHeart: t($r('app.string.shapeHeart')),
    shapePeople: t($r('app.string.shapePeople')),
    shapeFavorite: t($r('app.string.shapeFavorite')),
    addOne: t($r('app.string.addOne')),
    surfaceTitle: t($r('app.string.surfaceTitle')),
    surfacePending: t($r('app.string.surfacePending')),
    surfaceReady: t($r('app.string.surfaceReady')),
    surfaceError: t($r('app.string.surfaceError')),
    surfaceCard: t($r('app.string.surfaceCard')),
    motionIntro: t($r('app.string.motionIntro')),
    intensityLabel: t($r('app.string.intensityLabel')),
    intensityCalm: t($r('app.string.intensityCalm')),
    intensityStandard: t($r('app.string.intensityStandard')),
    intensityExpressive: t($r('app.string.intensityExpressive')),
    replay: t($r('app.string.replay')),
    entranceTitle: t($r('app.string.entranceTitle')),
    entranceCard: t($r('app.string.entranceCard')),
    entranceBody: t($r('app.string.entranceBody')),
    duration: t($r('app.string.duration')),
    reducedNote: t($r('app.string.reducedNote')),
    dotMotionTitle: t($r('app.string.dotMotionTitle')),
    photosIntro: t($r('app.string.photosIntro')),
    comparisonLabel: t($r('app.string.comparisonLabel')),
    original: t($r('app.string.original')),
    edited: t($r('app.string.edited')),
    modeLabel: t($r('app.string.modeLabel')),
    modeReveal: t($r('app.string.modeReveal')),
    modeBefore: t($r('app.string.modeBefore')),
    modeAfter: t($r('app.string.modeAfter')),
    modeSide: t($r('app.string.modeSide')),
    fitLabel: t($r('app.string.fitLabel')),
    fitCover: t($r('app.string.fitCover')),
    fitContain: t($r('app.string.fitContain')),
    ratioLabel: t($r('app.string.ratioLabel')),
    resetSplit: t($r('app.string.resetSplit')),
    split: t($r('app.string.split')),
    photosEditingNote: t($r('app.string.photosEditingNote')),
    moreMedia: t($r('app.string.moreMedia')),
    loadingImage: t($r('app.string.loadingImage')),
    imageUnavailable: t($r('app.string.imageUnavailable')),
    gaugeLabel: t($r('app.string.gaugeLabel')),
    gaugeValue: t($r('app.string.gaugeValue')),
    segmented: t($r('app.string.segmented')),
    chartLabel: t($r('app.string.chartLabel')),
    addReading: t($r('app.string.addReading')),
    resetData: t($r('app.string.resetData')),
    statLatest: t($r('app.string.statLatest')),
    statAverage: t($r('app.string.statAverage')),
    statPeak: t($r('app.string.statPeak')),
    statReadings: t($r('app.string.statReadings')),
    moreCharts: t($r('app.string.moreCharts')),
    themeLabel: t($r('app.string.themeLabel')),
    themeDefault: t($r('app.string.themeDefault')),
    themeDots: t($r('app.string.themeDots')),
    schemeLabel: t($r('app.string.schemeLabel')),
    schemeSystem: t($r('app.string.schemeSystem')),
    schemeLight: t($r('app.string.schemeLight')),
    schemeDark: t($r('app.string.schemeDark')),
    fontLabel: t($r('app.string.fontLabel')),
    fontSystem: t($r('app.string.fontSystem')),
    fontDotsNote: t($r('app.string.fontDotsNote')),
    previewTitle: t($r('app.string.previewTitle')),
    previewBody: t($r('app.string.previewBody')),
    loadingDefault: t($r('app.string.loadingDefault')),
    loadingSolid: t($r('app.string.loadingSolid')),
    accessibilityTitle: t($r('app.string.accessibilityTitle')),
    largeTextNote: t($r('app.string.largeTextNote')),
    contrastNote: t($r('app.string.contrastNote')),
    motionOn: t($r('app.string.motionOn')),
    motionOff: t($r('app.string.motionOff')),
    searchLabel: t($r('app.string.searchLabel')),
    searchPlaceholder: t($r('app.string.searchPlaceholder')),
    clearSearch: t($r('app.string.clearSearch')),
    noResultsTitle: t($r('app.string.noResultsTitle')),
    noResultsBody: t($r('app.string.noResultsBody')),
    addFavorite: t($r('app.string.addFavorite')),
    removeFavorite: t($r('app.string.removeFavorite')),
    componentHint: t($r('app.string.componentHint')),
    settingsTitle: t($r('app.string.settingsTitle')),
    languageLabel: t($r('app.string.languageLabel')),
    languageSystem: t($r('app.string.languageSystem')),
    languageEnglish: t($r('app.string.languageEnglish')),
    languageSpanish: t($r('app.string.languageSpanish')),
    languageChinese: t($r('app.string.languageChinese')),
    motionSettingNote: t($r('app.string.motionSettingNote')),
    clearShortcuts: t($r('app.string.clearShortcuts')),
    verificationTitle: t($r('app.string.verificationTitle')),
    verificationSummary: t($r('app.string.verificationSummary')),
    buildTitle: t($r('app.string.buildTitle')),
    source: t($r('app.string.source')),
    dirty: t($r('app.string.dirty')),
    clean: t($r('app.string.clean')),
    snapshot: t($r('app.string.snapshot')),
    categoriesTitle: t($r('app.string.categoriesTitle')),
    categoriesSubtitle: t($r('app.string.categoriesSubtitle')),
    categoryLabel: t($r('app.string.categoryLabel')),
    categoryAll: t($r('app.string.categoryAll')),
    categoryFoundations: t($r('app.string.categoryFoundations')),
    categoryActions: t($r('app.string.categoryActions')),
    categoryForms: t($r('app.string.categoryForms')),
    categoryFeedback: t($r('app.string.categoryFeedback')),
    categoryData: t($r('app.string.categoryData')),
    categoryAi: t($r('app.string.categoryAi')),
    categoryNavigation: t($r('app.string.categoryNavigation')),
    categoryOther: t($r('app.string.categoryOther')),
    exampleTitle: t($r('app.string.exampleTitle')),
    customizeTitle: t($r('app.string.customizeTitle')),
    customizeSubtitle: t($r('app.string.customizeSubtitle')),
    customizeOpen: t($r('app.string.customizeOpen')),
    customLabel: t($r('app.string.customLabel')),
    intentLabel: t($r('app.string.intentLabel')),
    intentPrimary: t($r('app.string.intentPrimary')),
    intentSecondary: t($r('app.string.intentSecondary')),
    intentQuiet: t($r('app.string.intentQuiet')),
    intentSuccess: t($r('app.string.intentSuccess')),
    intentDanger: t($r('app.string.intentDanger')),
    sizeLabel: t($r('app.string.sizeLabel')),
    sizeSmall: t($r('app.string.sizeSmall')),
    sizeMedium: t($r('app.string.sizeMedium')),
    sizeLarge: t($r('app.string.sizeLarge')),
    disabledToggle: t($r('app.string.disabledToggle')),
    loadingToggle: t($r('app.string.loadingToggle')),
    pressCount: t($r('app.string.pressCount')),
    aboutTitle: t($r('app.string.aboutTitle')),
    localData: t($r('app.string.localData')),
    documentationLink: t($r('app.string.documentationLink')),
    supportLink: t($r('app.string.supportLink')),
    privacyLink: t($r('app.string.privacyLink')),
    browserUnavailable: t($r('app.string.browserUnavailable')),
    exampleSource: t($r('app.string.exampleSource')),
    expandedLabel: t($r('app.string.expandedLabel')),
    collapsedLabel: t($r('app.string.collapsedLabel')),
    sourceUnavailable: t($r('app.string.sourceUnavailable')),
    codeTitle: t($r('app.string.codeTitle')),
    codeSubtitle: t($r('app.string.codeSubtitle')),
    copyCode: t($r('app.string.copyCode')),
    codeCopied: t($r('app.string.codeCopied')),
    codeCopyFailed: t($r('app.string.codeCopyFailed'))
  }
}

/** Resolves a preference to 'en', 'es' or 'zh'. Any Chinese locale uses the Simplified Chinese copy. */
export const resolvePlaygroundLanguage = (preference: string, systemLanguage: string): string => {
  const language = preference === 'en' || preference === 'es' || preference === 'zh' ? preference
    : systemLanguage.toLowerCase()

  if (language === 'es' || language.startsWith('es-') || language.startsWith('es_')) return 'es'
  if (language === 'zh' || language.startsWith('zh-') || language.startsWith('zh_')) return 'zh'

  return 'en'
}

const localeFor = (language: string): string =>
  language === 'es' ? 'es-ES' : language === 'zh' ? 'zh-Hans-CN' : 'en-US'

// Strings are fixed per locale, so each language resolves once instead of on every build pass.
const cache: Map<string, PlaygroundCopy> = new Map<string, PlaygroundCopy>()

let hostResources: resourceManager.ResourceManager | undefined = undefined

export const configurePlaygroundResources = (manager: resourceManager.ResourceManager | undefined): void => {
  hostResources = manager
  cache.clear()
}

/**
 * An override resource manager pins the locale, so the in-app language choice works without restarting
 * the ability or changing the system language. Falls back to the default manager when overrides fail.
 */
const managerFor = (language: string): resourceManager.ResourceManager | undefined => {
  const base = hostResources

  if (base === undefined) return undefined

  try {
    const configuration = base.getOverrideConfiguration()

    configuration.locale = localeFor(language)

    return base.getOverrideResourceManager(configuration)
  } catch (error) {
    console.warn('Lumen ArkUI playground could not pin the copy language; using the device language.')

    return base
  }
}

export const playgroundCopy = (language: string): PlaygroundCopy => {
  const cached = cache.get(language)

  if (cached !== undefined) return cached

  const manager = managerFor(language)
  let missing = false
  const copy = resolveCopy((resource: Resource): string => {
    try {
      if (manager !== undefined) return manager.getStringSync(resource.id)
    } catch (error) {
      // Report once below and keep going so one bad key cannot blank the whole shell.
    }
    missing = true

    return ''
  })

  if (missing) {
    console.error('Lumen ArkUI playground could not read some copy resources. Rebuild the entry module.')
  } else {
    cache.set(language, copy)
  }

  return copy
}

/** Replaces the single `{value}` placeholder; copy never needs more than one. */
export const fillCopy = (template: string, value: string | number): string => {
  const marker = template.indexOf('{value}')

  return marker < 0 ? template : template.slice(0, marker) + `${value}` + template.slice(marker + 7)
}
