// cspell:words Contraste revisado Diseño Espaciado Diario Semanal Mensual Frecuencia Rango Semana actualizaciones
// cspell:words Formato Negrita Cursiva Nombre proyecto Volumen Valoración muestra Notificaciones Estilo Comparar
// cspell:words Restablecer Ampliar Contraer Ajustes vista previa Texto grande compacto estados Predeterminado
// cspell:words Seleccionado Mixto Desactivado Correo electrónico Guardando cambios válido Revisado controles
// cspell:words hoy esta este Mes Día
import {
  LumenButton,
  LumenCheckbox,
  LumenDisclosure,
  LumenFieldGroup,
  LumenProvider,
  LumenRadioGroup,
  LumenRating,
  LumenSegmentedControl,
  LumenSlider,
  LumenTabs,
  LumenText,
  LumenTextField,
  LumenToggle,
  LumenToggleGroup,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenCalendarIconGraphic } from '@santi020k/lumen-react-native/icons/calendar'
import { LumenCalendarDaysIconGraphic } from '@santi020k/lumen-react-native/icons/calendar-days'
import { LumenSunIconGraphic } from '@santi020k/lumen-react-native/icons/sun'
import { type ReactElement, type ReactNode, useState } from 'react'
import { View } from 'react-native'

import {
  appearances,
  type ControlName,
  type GalleryRange,
  type GallerySample,
  galleryRanges,
  getAppearanceId,
  getAppearancePosition,
  getAppearanceTitle,
  getComparisonIndex,
  initialGallerySample,
  isGallerySampleModified,
  selectAppearance
} from './gallery-appearances'
import type { PlaygroundLocale } from './studio-model'

type Translate = (english: string, spanish: string) => string

const translator =
  (locale: PlaygroundLocale): Translate =>
  (english, spanish) =>
    locale === 'es' ? spanish : english

const rangeCopy: Record<GalleryRange, { badge: string; en: string; es: string; summary: [string, string] }> = {
  day: { badge: '3', en: 'Day', es: 'Día', summary: ['3 updates today', '3 actualizaciones hoy'] },
  week: { badge: '12', en: 'Week', es: 'Semana', summary: ['12 updates this week', '12 actualizaciones esta semana'] },
  month: { badge: '41', en: 'Month', es: 'Mes', summary: ['41 updates this month', '41 actualizaciones este mes'] }
}

const rangeIcons = { day: LumenSunIconGraphic, week: LumenCalendarIconGraphic, month: LumenCalendarDaysIconGraphic }

const isGalleryRange = (value: string): value is GalleryRange => galleryRanges.some(range => range === value)

interface GalleryControlProps {
  index: number
  locale: PlaygroundLocale
  name: ControlName
  sample: GallerySample
  update: (change: Partial<GallerySample>) => void
}

/** One look of a control. Every look on a card reads and writes the card's shared live sample. */
const GalleryControl = ({ name, index, locale, sample, update }: GalleryControlProps): ReactElement => {
  const l = translator(locale)
  const appearance = getAppearanceId(name, index)
  const ranges = galleryRanges.map(range => ({
    badge: rangeCopy[range].badge,
    icon: rangeIcons[range],
    label: rangeCopy[range][locale],
    value: range
  }))
  const chooseRange = (value: string): void => {
    if (isGalleryRange(value)) update({ range: value })
  }

  switch (name) {
    case 'Toggle': {
      const look = appearances[name][index] ?? appearances[name][0]

      return (
        <View style={{ gap: 4 }}>
          <LumenToggle
            label={l('Notifications', 'Notificaciones')}
            value={sample.notifications}
            onValueChange={notifications => {
              update({ notifications })
            }}
            appearance={look}
          />
          <LumenToggle
            label={l('Weekly digest', 'Resumen semanal')}
            value={sample.digest}
            onValueChange={digest => {
              update({ digest })
            }}
            appearance={look}
          />
        </View>
      )
    }
    case 'Checkbox': {
      const detailed = appearance === 'card' || appearance === 'descriptive'
      const look = appearances[name][index] ?? appearances[name][0]

      return (
        <View style={{ gap: appearance === 'compact' ? 0 : 6 }}>
          <LumenCheckbox
            label={l('Contrast reviewed', 'Contraste revisado')}
            description={detailed ? l('Text and controls', 'Texto y controles') : undefined}
            checked={sample.contrastReviewed}
            onCheckedChange={contrastReviewed => {
              update({ contrastReviewed })
            }}
            appearance={look}
          />
          <LumenCheckbox
            label={l('Layout reviewed', 'Diseño revisado')}
            description={detailed ? l('Spacing at larger sizes', 'Espaciado con texto grande') : undefined}
            checked={sample.layoutReviewed}
            onCheckedChange={layoutReviewed => {
              update({ layoutReviewed })
            }}
            appearance={look}
          />
        </View>
      )
    }
    case 'Radio group':
      return (
        <LumenRadioGroup
          label={l('Frequency', 'Frecuencia')}
          options={[
            { label: l('Daily', 'Diario'), value: 'day', icon: LumenSunIconGraphic },
            { label: l('Weekly', 'Semanal'), value: 'week', icon: LumenCalendarIconGraphic },
            { label: l('Monthly', 'Mensual'), value: 'month', icon: LumenCalendarDaysIconGraphic }
          ]}
          value={sample.frequency}
          onValueChange={frequency => {
            update({ frequency })
          }}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Tabs': {
      const [english, spanish] = rangeCopy[sample.range].summary

      return (
        <LumenTabs
          label={l('Range', 'Rango')}
          options={ranges}
          value={sample.range}
          onValueChange={chooseRange}
          appearance={appearances[name][index] ?? appearances[name][0]}
        >
          <LumenText tone="soft">{l(english, spanish)}</LumenText>
        </LumenTabs>
      )
    }
    case 'Segmented control':
      return (
        <LumenSegmentedControl
          label={l('Range', 'Rango')}
          showLabel={false}
          options={ranges.map(({ icon, label, value }) =>
            appearance === 'icons' ? { icon, label, value } : { label, value }
          )}
          value={sample.range}
          onValueChange={chooseRange}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Slider':
      return (
        <LumenSlider
          label={l('Volume', 'Volumen')}
          value={sample.volume}
          onValueChange={volume => {
            update({ volume })
          }}
          step={appearance === 'continuous' ? 1 : 10}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Rating':
      return (
        <LumenRating
          label={l('Sample rating', 'Valoración de muestra')}
          value={sample.rating}
          onValueChange={rating => {
            update({ rating })
          }}
          formatOption={(option, max) => l(`${option} of ${max}`, `${option} de ${max}`)}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
    case 'Text field':
      // The field group keeps a visible, associated label above every frame style, minimal included.
      return (
        <LumenFieldGroup label={l('Project name', 'Nombre del proyecto')}>
          <LumenTextField
            placeholder="Lumen Studio"
            value={sample.text}
            onChangeText={text => {
              update({ text })
            }}
            appearance={appearances[name][index] ?? appearances[name][0]}
          />
        </LumenFieldGroup>
      )
    case 'Toggle group':
      return (
        <LumenToggleGroup
          label={l('Formatting', 'Formato')}
          items={[
            { value: 'bold', label: l('Bold', 'Negrita') },
            { value: 'italic', label: l('Italic', 'Cursiva') }
          ]}
          value={sample.formats}
          onValueChange={formats => {
            update({ formats })
          }}
          appearance={appearances[name][index] ?? appearances[name][0]}
        />
      )
  }
}

export const GalleryAppearance = ({
  name,
  expanded,
  expand,
  details,
  locale = 'en'
}: {
  name: ControlName
  details: ReactElement
  expanded: boolean
  expand: (next: boolean) => void
  locale?: PlaygroundLocale
}): ReactElement => {
  const l = translator(locale)
  const count = appearances[name].length
  const [selection, setSelection] = useState({ compared: 1, selected: 0 })
  const [open, setOpen] = useState(false)
  const [sample, setSample] = useState<GallerySample>(initialGallerySample)
  const theme = useLumenTheme()
  const index = selection.selected
  const other = getComparisonIndex(index, selection.compared, count)
  const options = appearances[name].map((_, i) => ({ label: getAppearanceTitle(name, i, locale), value: String(i) }))
  const current = getAppearanceTitle(name, index, locale)
  const position = getAppearancePosition(index, count, locale)
  const modified = isGallerySampleModified(sample) || index !== 0 || selection.compared !== 1
  const column = { flexBasis: 240, flexGrow: 1, minWidth: 0, gap: theme.spacing.sm }
  const update = (change: Partial<GallerySample>): void => {
    setSample(previous => ({ ...previous, ...change }))
  }

  return (
    <>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, flexWrap: 'wrap' }}>
        <LumenText accessibilityRole="header" variant="label" style={{ flexGrow: 1, flexBasis: 74 }}>
          {name}
        </LumenText>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs, maxWidth: '100%' }}>
          <LumenButton
            style={{ flexShrink: 1 }}
            size="sm"
            intent="secondary"
            accessibilityLabel={l(
              `${name} style: ${current}, ${position}`,
              `Estilo de ${name}: ${current}, ${position}`
            )}
            accessibilityState={{ expanded: open }}
            onPress={() => {
              setOpen(!open)
            }}
          >{`${current} · ${position}`}</LumenButton>
          {details}
        </View>
      </View>
      {open && (
        <LumenRadioGroup
          label={l(`${name} style`, `Estilo de ${name}`)}
          options={options}
          value={String(index)}
          onValueChange={value => {
            setSelection(previous => selectAppearance(Number(value), previous, count))
            setOpen(false)
          }}
        />
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.md }}>
        <View style={column}>
          {expanded && <LumenText variant="label">{current}</LumenText>}
          <GalleryControl name={name} index={index} locale={locale} sample={sample} update={update} />
        </View>
        {expanded && other !== index && (
          <View style={column}>
            <LumenText variant="label">{getAppearanceTitle(name, other, locale)}</LumenText>
            <GalleryControl name={name} index={other} locale={locale} sample={sample} update={update} />
          </View>
        )}
      </View>
      {expanded && (
        <LumenRadioGroup
          label={l('Compare with', 'Comparar con')}
          appearance="horizontal"
          options={options.filter(item => item.value !== String(index))}
          value={String(other)}
          onValueChange={value => {
            setSelection(previous => ({ ...previous, compared: Number(value) }))
          }}
        />
      )}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm }}>
        <LumenButton
          size="sm"
          intent="quiet"
          onPress={() => {
            expand(!expanded)
          }}
        >
          {expanded ? l('Collapse', 'Contraer') : l('Expand and compare', 'Ampliar y comparar')}
        </LumenButton>
        <LumenButton
          accessibilityLabel={l(`Reset ${name} sample`, `Restablecer muestra de ${name}`)}
          disabled={!modified}
          size="sm"
          intent="quiet"
          onPress={() => {
            setSelection({ compared: 1, selected: 0 })
            setSample(initialGallerySample)
            setOpen(false)
          }}
        >
          {l('Reset', 'Restablecer')}
        </LumenButton>
      </View>
    </>
  )
}

export const GalleryPreview = ({
  children,
  locale = 'en'
}: {
  children: ReactNode
  locale?: PlaygroundLocale
}): ReactElement => {
  const l = translator(locale)
  const [expanded, expand] = useState(false)
  const [compact, setCompact] = useState(false)
  const [large, setLarge] = useState(false)
  const [compare, setCompare] = useState(false)
  const theme = useLumenTheme()
  const sizes = theme.fontSizes
  const reviewed = l('Reviewed', 'Revisado')
  const states = [
    { checked: false, disabled: false, indeterminate: false, title: l('Default', 'Predeterminado') },
    { checked: true, disabled: false, indeterminate: false, title: l('Selected', 'Seleccionado') },
    { checked: false, disabled: false, indeterminate: true, title: l('Mixed', 'Mixto') },
    { checked: false, disabled: true, indeterminate: false, title: l('Disabled', 'Desactivado') }
  ]
  const preview = {
    ...theme,
    fontSizes: large
      ? {
          xs: sizes.xs * 1.35,
          sm: sizes.sm * 1.35,
          md: sizes.md * 1.35,
          lg: sizes.lg * 1.35,
          xl: sizes.xl * 1.35,
          '2xl': sizes['2xl'] * 1.35
        }
      : sizes,
    spacing: compact
      ? { ...theme.spacing, md: theme.spacing.sm, lg: theme.spacing.md, xl: theme.spacing.lg }
      : theme.spacing
  }

  return (
    <>
      <LumenDisclosure
        title={l('Preview settings', 'Ajustes de vista previa')}
        expanded={expanded}
        onExpandedChange={expand}
      >
        <LumenToggle label={l('Compact spacing', 'Espaciado compacto')} value={compact} onValueChange={setCompact} />
        <LumenToggle label={l('Larger text', 'Texto grande')} value={large} onValueChange={setLarge} />
        <LumenToggle label={l('Compare states', 'Comparar estados')} value={compare} onValueChange={setCompare} />
        {compare && (
          <View style={{ gap: theme.spacing.sm }}>
            {/* One label in every state, so only the state itself differs between rows. */}
            {states.map(state => (
              <View key={state.title} style={{ gap: theme.spacing.xs }}>
                <LumenText tone="soft" variant="caption">
                  {state.title}
                </LumenText>
                <LumenCheckbox
                  checked={state.checked}
                  disabled={state.disabled}
                  indeterminate={state.indeterminate}
                  label={reviewed}
                  onCheckedChange={() => undefined}
                />
              </View>
            ))}
            <LumenTextField
              accessibilityLabel={l('Invalid email', 'Correo electrónico no válido')}
              error
              value="demo"
              readOnly
            />
            <LumenButton loading>{l('Saving changes', 'Guardando cambios')}</LumenButton>
          </View>
        )}
      </LumenDisclosure>
      <LumenProvider theme={preview}>{children}</LumenProvider>
    </>
  )
}
