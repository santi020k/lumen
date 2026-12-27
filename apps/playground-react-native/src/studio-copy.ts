// cspell:words recientes Estudios Inicio Ejemplos Componentes Ajustes Revisión contraste Texto principal suave atenuado sobre
// cspell:words lienzo superficie tema activo Vista previa texto grande pedido sale mañana Síguelo desde página pedidos
// cspell:words Pedido confirmado Esquema Oscuro Claro Sistema Abrir ajustes Tamaño Grande Máximo Tema Volver inicio
// cspell:words Meta semanal meta ejemplo salud catálogo Semana siguiente Sesiones esta semana Calma alrededor contenido
// cspell:words Densidad Alta Baja Toca puntos para crear onda Patrón Órbita Onda Barrido vivo animan Activa Reducir
// cspell:words movimiento sistema cuadros fijos está activado así muestran Forma Cifra Estrella Palabra Estado Pendiente
// cspell:words Listo subida falló Subiendo Subida terminada Tono Acento Marca Neutro Añadir favoritos Quitar Apariencia
// cspell:words Explorar componentes categoría ejemplos Favoritos campo producto Abiertos recientemente Versión accesos
// cspell:words directos Abre componente verlo aquí Guarda cualquier dispositivo Elige vista cambiar aspecto Explora
// cspell:words nativos estilo todo Prueba temas Repetir entrada tarjetas suben lugar tras otra Desactivado Activado sigue
// cspell:words ajuste entradas aparecen inmediato Navegación adapta Muestra cambios signo Sube aparece escala inicial
// cspell:words Pega números internacionales Reorganiza cifras Pilas deslizables destacado versión Novedades Editada
// cspell:words Compara foto editada Recortar ampliar Pellizca arrastra controles encuadrar Mostrar edición Restablecer
// cspell:words Encuadra paisaje editado curso Ponle nombre proyecto Nombre Preparación Revisa detalles pasos Temas
// cspell:words esquemas tamaño indicador gráfico avanzan Datos Puntos patrones estados formas tonos Movimiento Repite
// cspell:words reducido antes después luego recorta amplía Fotos
import type { NewInReleaseComponent, PlaygroundLocale, StudioPage } from './studio-model'

interface StudioPageCopy {
  summary: string
  title: string
}

export interface StudioCopy {
  appearance: {
    contrast: string
    contrastHint: string
    largeText: string
    preview: string
    previewBody: string
    previewTitle: string
    scheme: string
    schemes: { dark: string; light: string; system: string }
    settings: string
    textSize: string
    textSizes: { default: string; large: string; largest: string }
    themes: string
  }
  back: string
  data: {
    gauge: string
    gaugeValue: string
    healthExample: string
    replay: string
    series: string
    trend: string
    week: string
    weekDays: readonly string[]
  }
  dots: {
    calm: string
    density: string
    densities: { high: string; low: string; medium: string }
    fieldHint: string
    pattern: string
    patterns: { orbit: string; ripple: string; scan: string }
    preview: string
    reducedMotionOff: string
    reducedMotionOn: string
    shape: string
    shapes: { count: string; star: string; word: string }
    state: string
    states: { error: string; pending: string; success: string }
    statusLabels: { error: string; pending: string; success: string }
    tone: string
    tones: { accent: string; brand: string; neutral: string }
  }
  home: {
    appearance: string
    browse: string
    categories: string
    categoryCount: string
    examples: string
    favorites: string
    heroHint: string
    openExamples: string
    productExamples: string
    recent: string
    releaseMark: string
    shortcuts: string
    shortcutsEmpty: string
    shortcutsSubtitle: string
    studios: string
    studiosSubtitle: string
    tagline: string
    themeSubtitle: string
    themeCount: string
    themeTitle: string
  }
  motion: {
    entrance: string
    entranceBody: string
    off: string
    on: string
    reducedOff: string
    reducedOn: string
    replay: string
    systemPreference: string
  }
  navigation: { components: string; examples: string; home: string; label: string; settings: string }
  newIn: {
    items: Record<NewInReleaseComponent, string>
    subtitle: string
    title: string
  }
  photos: {
    after: string
    before: string
    compare: string
    edit: string
    editHint: string
    nudgeLeft: string
    nudgeRight: string
    position: string
    reset: string
    viewport: string
  }
  preview: {
    heading: string
    inProgress: string
    nameError: string
    nameLabel: string
    open: string
    progress: string
    ready: string
    review: string
    steps: string
  }
  favorite: { add: string; remove: string }
  studios: Record<StudioPage, StudioPageCopy>
}

/** Replaces every `{name}` placeholder; split and join keep it linear and free of pattern syntax. */
export const formatStudioCopy = (template: string, values: Record<string, number | string>): string =>
  Object.entries(values).reduce((text, [key, value]) => text.split(`{${key}}`).join(String(value)), template)

export const studioCopy: Record<PlaygroundLocale, StudioCopy> = {
  en: {
    appearance: {
      contrast: 'Contrast check',
      contrastHint: 'Ink, soft and muted text on the canvas and surface of the active theme.',
      largeText: 'Large text preview',
      preview: 'Change text size',
      previewBody: 'Your order ships tomorrow. Track it from the orders page.',
      previewTitle: 'Order confirmed',
      scheme: 'Color scheme',
      schemes: { dark: 'Dark', light: 'Light', system: 'System' },
      settings: 'Open settings',
      textSize: 'Text size',
      textSizes: { default: 'Default', large: 'Large', largest: 'Largest' },
      themes: 'Theme'
    },
    back: 'Back to home',
    data: {
      gauge: 'Weekly goal',
      gaugeValue: '{value}% of goal',
      healthExample: 'Open the catalog health example',
      replay: 'Next week',
      series: 'Sessions',
      trend: 'Sessions this week',
      week: 'Week {week}',
      weekDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    },
    dots: {
      calm: 'Calm around content',
      density: 'Density',
      densities: { high: 'High', low: 'Low', medium: 'Medium' },
      fieldHint: 'Tap the dots to send a ripple.',
      pattern: 'Pattern',
      patterns: { orbit: 'Orbit', ripple: 'Ripple', scan: 'Scan' },
      preview: 'Live preview',
      reducedMotionOff: 'Dots animate. Turn on Reduce Motion in system settings to see still frames.',
      reducedMotionOn: 'Reduce Motion is on, so the dots show still frames.',
      shape: 'Shape',
      shapes: { count: 'Count', star: 'Star', word: 'Word' },
      state: 'State',
      states: { error: 'Error', pending: 'Pending', success: 'Success' },
      statusLabels: { error: 'Upload failed', pending: 'Uploading', success: 'Upload finished' },
      tone: 'Tone',
      tones: { accent: 'Accent', brand: 'Brand', neutral: 'Neutral' }
    },
    favorite: { add: 'Add to favorites', remove: 'Remove from favorites' },
    home: {
      appearance: 'Appearance',
      browse: 'Browse components',
      categories: 'Browse by category',
      categoryCount: '{count} components',
      examples: 'Open examples',
      favorites: 'Favorites',
      heroHint: 'Tap the field to send a ripple.',
      openExamples: 'Open example',
      productExamples: 'Product examples',
      recent: 'Recently opened',
      releaseMark: 'Version {version}',
      shortcuts: 'Your shortcuts',
      shortcutsEmpty: 'Open a component to see it here. Save favorites from any component page.',
      shortcutsSubtitle: 'Favorites and recent components on this device.',
      studios: 'Studios',
      studiosSubtitle: 'Pick a preview to change how it looks and moves.',
      tagline: 'Explore native components',
      themeSubtitle: 'Tap a theme to restyle the whole playground.',
      themeCount: '{count} themes',
      themeTitle: 'Try a theme'
    },
    motion: {
      entrance: 'Entrance replay',
      entranceBody: 'Cards rise into place one after another.',
      off: 'Off',
      on: 'On',
      reducedOff: 'Motion follows the system setting.',
      reducedOn: 'Reduce Motion is on, so entrances appear at once.',
      replay: 'Replay',
      systemPreference: 'System Reduce Motion'
    },
    navigation: {
      components: 'Components',
      examples: 'Examples',
      home: 'Home',
      label: 'Playground navigation',
      settings: 'Settings'
    },
    newIn: {
      items: {
        Banner: 'Adapts to larger text',
        'Animated number': 'Shows signed changes',
        Entrance: 'Rise and pop with a starting scale',
        'Phone input': 'Pastes international numbers',
        'Stat group': 'Wraps stats for large text',
        'Swipe card': 'Swipeable card stacks'
      },
      subtitle: 'Curated highlights from this release.',
      title: 'New in {version}'
    },
    photos: {
      after: 'Edited',
      before: 'Original',
      compare: 'Compare the original and edited photo',
      edit: 'Crop and zoom',
      editHint: 'Pinch, drag or use the controls to frame the photo.',
      nudgeLeft: 'Show more of the original',
      nudgeRight: 'Show more of the edit',
      position: '{value}% edited',
      reset: 'Reset edits',
      viewport: 'Frame the landscape'
    },
    preview: {
      heading: 'Project preview',
      inProgress: 'In progress',
      nameError: 'Give your project a name.',
      nameLabel: 'Project name',
      open: 'Open example',
      progress: 'Project readiness',
      ready: 'Ready',
      review: 'Review the details',
      steps: '{count} of 2 steps'
    },
    studios: {
      appearance: { summary: 'Themes, color schemes, text size and contrast.', title: 'Appearance' },
      data: { summary: 'A live gauge and chart you can advance week by week.', title: 'Data' },
      dots: { summary: 'Density, patterns, states, shapes and tones.', title: 'Dots' },
      motion: { summary: 'Replay entrances and compare reduced motion.', title: 'Motion' },
      photos: { summary: 'Compare before and after, then crop and zoom.', title: 'Photos' }
    }
  },
  es: {
    appearance: {
      contrast: 'Revisión de contraste',
      contrastHint: 'Texto principal, suave y atenuado sobre el lienzo y la superficie del tema activo.',
      largeText: 'Vista previa de texto grande',
      preview: 'Cambiar tamaño del texto',
      previewBody: 'Tu pedido sale mañana. Síguelo desde la página de pedidos.',
      previewTitle: 'Pedido confirmado',
      scheme: 'Esquema de color',
      schemes: { dark: 'Oscuro', light: 'Claro', system: 'Sistema' },
      settings: 'Abrir ajustes',
      textSize: 'Tamaño del texto',
      textSizes: { default: 'Normal', large: 'Grande', largest: 'Máximo' },
      themes: 'Tema'
    },
    back: 'Volver al inicio',
    data: {
      gauge: 'Meta semanal',
      gaugeValue: '{value} % de la meta',
      healthExample: 'Abrir el ejemplo de salud del catálogo',
      replay: 'Semana siguiente',
      series: 'Sesiones',
      trend: 'Sesiones de esta semana',
      week: 'Semana {week}',
      weekDays: ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom']
    },
    dots: {
      calm: 'Calma alrededor del contenido',
      density: 'Densidad',
      densities: { high: 'Alta', low: 'Baja', medium: 'Media' },
      fieldHint: 'Toca los puntos para crear una onda.',
      pattern: 'Patrón',
      patterns: { orbit: 'Órbita', ripple: 'Onda', scan: 'Barrido' },
      preview: 'Vista previa en vivo',
      reducedMotionOff:
        'Los puntos se animan. Activa Reducir movimiento en los ajustes del sistema para ver cuadros fijos.',
      reducedMotionOn: 'Reducir movimiento está activado, así que los puntos muestran cuadros fijos.',
      shape: 'Forma',
      shapes: { count: 'Cifra', star: 'Estrella', word: 'Palabra' },
      state: 'Estado',
      states: { error: 'Error', pending: 'Pendiente', success: 'Listo' },
      statusLabels: { error: 'La subida falló', pending: 'Subiendo', success: 'Subida terminada' },
      tone: 'Tono',
      tones: { accent: 'Acento', brand: 'Marca', neutral: 'Neutro' }
    },
    favorite: { add: 'Añadir a favoritos', remove: 'Quitar de favoritos' },
    home: {
      appearance: 'Apariencia',
      browse: 'Explorar componentes',
      categories: 'Explorar por categoría',
      categoryCount: '{count} componentes',
      examples: 'Abrir ejemplos',
      favorites: 'Favoritos',
      heroHint: 'Toca el campo para crear una onda.',
      openExamples: 'Abrir ejemplo',
      productExamples: 'Ejemplos de producto',
      recent: 'Abiertos recientemente',
      releaseMark: 'Versión {version}',
      shortcuts: 'Tus accesos directos',
      shortcutsEmpty: 'Abre un componente para verlo aquí. Guarda favoritos desde la página de cualquier componente.',
      shortcutsSubtitle: 'Favoritos y componentes recientes en este dispositivo.',
      studios: 'Estudios',
      studiosSubtitle: 'Elige una vista para cambiar su aspecto y movimiento.',
      tagline: 'Explora los componentes nativos',
      themeSubtitle: 'Toca un tema para cambiar el estilo de todo el playground.',
      themeCount: '{count} temas',
      themeTitle: 'Prueba un tema'
    },
    motion: {
      entrance: 'Repetir la entrada',
      entranceBody: 'Las tarjetas suben a su lugar una tras otra.',
      off: 'Desactivado',
      on: 'Activado',
      reducedOff: 'El movimiento sigue el ajuste del sistema.',
      reducedOn: 'Reducir movimiento está activado, así que las entradas aparecen de inmediato.',
      replay: 'Repetir',
      systemPreference: 'Reducir movimiento del sistema'
    },
    navigation: {
      components: 'Catálogo',
      examples: 'Ejemplos',
      home: 'Inicio',
      label: 'Navegación del playground',
      settings: 'Ajustes'
    },
    newIn: {
      items: {
        Banner: 'Se adapta al texto grande',
        'Animated number': 'Muestra cambios con signo',
        Entrance: 'Sube o aparece con escala inicial',
        'Phone input': 'Pega números internacionales',
        'Stat group': 'Reorganiza las cifras con texto grande',
        'Swipe card': 'Pilas de tarjetas deslizables'
      },
      subtitle: 'Lo más destacado de esta versión.',
      title: 'Novedades de {version}'
    },
    photos: {
      after: 'Editada',
      before: 'Original',
      compare: 'Compara la foto original y la editada',
      edit: 'Recortar y ampliar',
      editHint: 'Pellizca, arrastra o usa los controles para encuadrar la foto.',
      nudgeLeft: 'Mostrar más del original',
      nudgeRight: 'Mostrar más de la edición',
      position: '{value} % editado',
      reset: 'Restablecer edición',
      viewport: 'Encuadra el paisaje'
    },
    preview: {
      heading: 'Vista previa del proyecto',
      inProgress: 'En curso',
      nameError: 'Ponle un nombre a tu proyecto.',
      nameLabel: 'Nombre del proyecto',
      open: 'Abrir ejemplo',
      progress: 'Preparación del proyecto',
      ready: 'Listo',
      review: 'Revisa los detalles',
      steps: '{count} de 2 pasos'
    },
    studios: {
      appearance: { summary: 'Temas, esquemas de color, tamaño del texto y contraste.', title: 'Apariencia' },
      data: { summary: 'Un indicador y un gráfico en vivo que avanzan semana a semana.', title: 'Datos' },
      dots: { summary: 'Densidad, patrones, estados, formas y tonos.', title: 'Puntos' },
      motion: { summary: 'Repite entradas y compara el movimiento reducido.', title: 'Movimiento' },
      photos: { summary: 'Compara antes y después, luego recorta y amplía.', title: 'Fotos' }
    }
  }
}
