import {
  LumenBarChart,
  LumenButton,
  LumenButtonGroup,
  LumenDivider,
  LumenEmptyState,
  LumenErrorState,
  LumenFieldGroup,
  LumenIcon,
  LumenIconButton,
  LumenListRow,
  LumenSearchField,
  LumenSegmentedControl,
  LumenSheet,
  LumenSpinner,
  LumenStatusBar,
  LumenText,
  LumenTextarea,
  LumenTextField,
  useLumenTheme
} from '@santi020k/lumen-react-native'
import { LumenChevronRightIconGraphic } from '@santi020k/lumen-react-native/icons/chevron-right'
import { LumenInboxIconGraphic } from '@santi020k/lumen-react-native/icons/inbox'
import { LumenSearchXIconGraphic } from '@santi020k/lumen-react-native/icons/search-x'
import { LumenSettingsIconGraphic } from '@santi020k/lumen-react-native/icons/settings'
import { type ComponentRef, type ReactElement, useEffect, useRef, useState } from 'react'
import {
  BackHandler,
  FlatList,
  Platform,
  ScrollView,
  StyleSheet,
  type TextInput,
  useWindowDimensions,
  View
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { usePlaygroundContentWidth } from './playground-ui.internal'
import {
  filterWorkspaceRecords,
  formatWorkspaceCount,
  getWorkspaceSettingsSummary,
  updateWorkspaceRecord,
  type WorkspaceRecord,
  workspaceRecords
} from './workspace-model'

type WorkspaceState = 'empty' | 'error' | 'loading' | 'success'

const isWorkspaceState = (value: string): value is WorkspaceState =>
  ['success', 'loading', 'empty', 'error'].includes(value)

const copy = {
  en: {
    back: 'Back',
    cancel: 'Cancel',
    clear: 'Clear search',
    edit: 'Edit record',
    empty: 'No records found',
    error: 'Records could not load',
    invalid: 'Enter a name.',
    language: 'Language',
    list: 'Records',
    loading: 'Loading',
    name: 'Name',
    note: 'Notes',
    required: 'required',
    retry: 'Retry',
    save: 'Save',
    saved: 'Changes saved locally',
    search: 'Search records',
    states: 'Example state',
    title: 'Workspace',
    chart: 'Weekly activity',
    chartDescription: 'Changes per day',
    chartDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
    chartSummary: 'Weekly activity, five values.',
    chartLabels: {
      viewData: 'View chart data',
      chartData: 'Chart data',
      chartLegend: 'Legend',
      category: 'Category',
      series: 'Series',
      value: 'Value',
      notAvailable: 'Not available',
      empty: 'No data available.'
    },
    series: 'Changes',
    direction: 'Preview direction',
    stateLabels: { success: 'Ready', loading: 'Loading', empty: 'Empty', error: 'Error' },
    count: '{count} records',
    done: 'Done',
    select: 'Select a record',
    selectDescription: 'Its notes, edit action, and weekly activity appear here.',
    settings: 'Demo settings',
    settingsDescription: 'Local preview options. They change this example only.'
  },
  es: {
    back: 'Volver',
    cancel: 'Cancelar',
    clear: 'Borrar búsqueda',
    edit: 'Editar registro',
    empty: 'No se encontraron registros',
    error: 'No se pudieron cargar los registros',
    invalid: 'Introduce un nombre.',
    language: 'Idioma',
    list: 'Registros',
    loading: 'Cargando',
    name: 'Nombre',
    note: 'Notas',
    required: 'obligatorio',
    retry: 'Reintentar',
    save: 'Guardar',
    saved: 'Cambios guardados localmente',
    search: 'Buscar registros',
    states: 'Estado del ejemplo',
    title: 'Espacio de trabajo',
    chart: 'Actividad semanal',
    chartDescription: 'Cambios por día',
    chartDays: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie'],
    chartSummary: 'Actividad semanal, cinco valores.',
    chartLabels: {
      viewData: 'Ver datos del gráfico',
      chartData: 'Datos del gráfico',
      chartLegend: 'Leyenda',
      category: 'Categoría',
      series: 'Serie',
      value: 'Valor',
      notAvailable: 'No disponible',
      empty: 'No hay datos disponibles.'
    },
    series: 'Cambios',
    direction: 'Vista de dirección',
    stateLabels: { success: 'Listo', loading: 'Cargando', empty: 'Vacío', error: 'Error' },
    count: '{count} registros',
    done: 'Listo',
    select: 'Selecciona un registro',
    selectDescription: 'Aquí aparecen sus notas, la acción de edición y la actividad semanal.',
    settings: 'Ajustes de la demo',
    settingsDescription: 'Opciones locales de vista previa. Solo cambian este ejemplo.'
  }
}

const cleanWorkspaceDraft = (draft: WorkspaceRecord | null): WorkspaceRecord | null =>
  draft?.name.trim() ? { ...draft, name: draft.name.trim() } : null

const useWideWorkspace = (): boolean => {
  const width = usePlaygroundContentWidth()
  const { fontScale } = useWindowDimensions()

  return width >= 840 && fontScale < 2
}

const showWorkspaceList = (wide: boolean, selected: WorkspaceRecord | null): boolean => wide || !selected

const getWorkspaceRecords = (state: WorkspaceState, records: WorkspaceRecord[], query: string): WorkspaceRecord[] =>
  state === 'success' ? filterWorkspaceRecords(records, query) : []

const WorkspacePlaceholder = ({
  state,
  text,
  onRetry
}: {
  state: WorkspaceState
  text: typeof copy.en
  onRetry: () => void
}): ReactElement => {
  if (state === 'loading') return <LumenSpinner accessibilityLabel={text.loading} />

  if (state === 'error') {
    return <LumenErrorState title={text.error} actions={<LumenButton onPress={onRetry}>{text.retry}</LumenButton>} />
  }

  // A ready list with no rows means the search matched nothing; the empty state has no records at all.
  return (
    <LumenEmptyState
      graphic={
        <LumenIcon decorative icon={state === 'success' ? LumenSearchXIconGraphic : LumenInboxIconGraphic} size="lg" />
      }
      title={text.empty}
    />
  )
}

/**
 * One compact record row: the name with a one-line note preview, the list row's selected fill for the
 * open record, and a chevron when the detail opens as its own screen.
 */
const WorkspaceRecordRow = ({
  onPress,
  record,
  selected,
  showChevron
}: {
  onPress: () => void
  record: WorkspaceRecord
  selected: boolean
  showChevron: boolean
}): ReactElement => {
  const theme = useLumenTheme()

  return (
    <LumenListRow
      accessibilityLabel={record.name}
      onPress={onPress}
      selected={selected}
      trailing={
        showChevron ? (
          <LumenIcon color={theme.colors.inkMuted} decorative icon={LumenChevronRightIconGraphic} size="sm" />
        ) : undefined
      }
    >
      <LumenText numberOfLines={1} variant="label">
        {record.name}
      </LumenText>
      {record.note.trim().length > 0 && (
        <LumenText numberOfLines={1} tone="muted" variant="caption">
          {record.note}
        </LumenText>
      )}
    </LumenListRow>
  )
}

/** A hairline between compact rows, inset to the row text like grouped lists. */
const RecordSeparator = (): ReactElement => {
  const theme = useLumenTheme()

  return <LumenDivider style={{ marginLeft: theme.spacing.lg }} />
}

const useWorkspaceBackNavigation = (
  selected: WorkspaceRecord | null,
  wide: boolean,
  draft: WorkspaceRecord | null,
  onBack: () => void
): void => {
  useEffect(() => {
    if (Platform.OS !== 'android') return

    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!selected || wide || draft) return false

      onBack()

      return true
    })

    return () => {
      subscription.remove()
    }
  }, [draft, onBack, selected, wide])
}

/** App-owned navigation, safe areas, virtualized data, and form state around public Lumen primitives. */
export const WorkspaceExample = ({ onBack }: { onBack: () => void }): ReactElement => {
  const theme = useLumenTheme()
  const insets = useSafeAreaInsets()
  const wide = useWideWorkspace()
  const [locale, setLocale] = useState<'en' | 'es'>('en')
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr')
  const [state, setState] = useState<WorkspaceState>('success')
  const [records, setRecords] = useState(workspaceRecords)
  const [query, setQuery] = useState('')
  const [selected, setSelected] = useState<WorkspaceRecord | null>(null)
  const [draft, setDraft] = useState<WorkspaceRecord | null>(null)
  const [saved, setSaved] = useState(false)
  const [settingsVisible, setSettingsVisible] = useState(false)
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null)
  const editRef = useRef<ComponentRef<typeof View>>(null)
  const settingsRef = useRef<ComponentRef<typeof View>>(null)
  const text = copy[locale]
  const visibleRecords = getWorkspaceRecords(state, records, query)

  useWorkspaceBackNavigation(selected, wide, draft, () => {
    setSelected(null)
  })

  const save = (): void => {
    const updated = cleanWorkspaceDraft(draft)

    if (!updated) return

    setRecords(current => updateWorkspaceRecord(current, updated))

    setSelected(updated)

    setDraft(null)

    setSaved(true)
  }

  const settingsSummary = getWorkspaceSettingsSummary({ direction, locale, stateLabel: text.stateLabels[state] })

  const settingsControls = (
    <View style={{ gap: theme.spacing.lg, direction }}>
      <LumenSegmentedControl
        label={text.language}
        value={locale}
        options={[
          { label: 'English', value: 'en' },
          { label: 'Español', value: 'es' }
        ]}
        onValueChange={value => {
          if (value === 'en' || value === 'es') setLocale(value)
        }}
      />
      <LumenSegmentedControl
        label={text.direction}
        value={direction}
        options={[
          { label: 'LTR', value: 'ltr' },
          { label: 'RTL', value: 'rtl' }
        ]}
        onValueChange={value => {
          if (value === 'ltr' || value === 'rtl') setDirection(value)
        }}
      />
      <LumenSegmentedControl
        label={text.states}
        value={state}
        options={(['success', 'loading', 'empty', 'error'] as const).map(value => ({
          label: text.stateLabels[value],
          value
        }))}
        onValueChange={value => {
          if (isWorkspaceState(value)) setState(value)
        }}
      />
    </View>
  )

  const controls = (
    <View style={{ gap: theme.spacing.md, padding: theme.spacing.md }}>
      <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between' }}>
        <LumenButton intent="quiet" onPress={onBack}>
          {text.back}
        </LumenButton>
        <LumenIconButton
          icon={LumenSettingsIconGraphic}
          intent="outline"
          label={text.settings}
          onPress={() => {
            setSettingsVisible(true)
          }}
          ref={settingsRef}
          testID="workspace-settings"
        />
      </View>
      <View style={{ gap: theme.spacing.xs }}>
        <LumenText accessibilityRole="header" variant="title">
          {text.title}
        </LumenText>
        <LumenText accessibilityLiveRegion="polite" tone="muted" variant="caption">
          {`${formatWorkspaceCount(text.count, visibleRecords.length, locale)} · ${settingsSummary}`}
        </LumenText>
      </View>
      <LumenSearchField
        accessibilityLabel={text.search}
        clearLabel={text.clear}
        prompt={text.search}
        value={query}
        onChangeText={setQuery}
      />
    </View>
  )

  const empty = (
    <WorkspacePlaceholder
      state={state}
      text={text}
      onRetry={() => {
        setState('success')
      }}
    />
  )

  return (
    <View style={{ flex: 1, direction, backgroundColor: theme.colors.canvas }}>
      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        {showWorkspaceList(wide, selected) && (
          <FlatList
            accessibilityLabel={text.list}
            data={visibleRecords}
            keyExtractor={record => record.id}
            keyboardShouldPersistTaps="handled"
            // Inset the placeholder to the controls' column; the detail pane already pads it.
            ListEmptyComponent={<View style={{ paddingHorizontal: theme.spacing.md }}>{empty}</View>}
            ListHeaderComponent={controls}
            ItemSeparatorComponent={RecordSeparator}
            contentContainerStyle={{ paddingBottom: theme.spacing.lg }}
            // A tablet keeps a readable list column beside the detail pane.
            style={wide ? { flexBasis: 360, flexGrow: 0, flexShrink: 0 } : { flex: 1 }}
            renderItem={({ item }) => (
              <WorkspaceRecordRow
                record={item}
                selected={selected?.id === item.id}
                showChevron={!wide}
                onPress={() => {
                  setSelected(item)

                  setSaved(false)
                }}
              />
            )}
          />
        )}
        {wide && <View style={{ backgroundColor: theme.colors.line, width: StyleSheet.hairlineWidth }} />}
        {wide && !selected && (
          <View style={{ flex: 1, justifyContent: 'center', padding: theme.spacing.xl }}>
            <LumenEmptyState
              description={text.selectDescription}
              graphic={<LumenIcon decorative icon={LumenInboxIconGraphic} size="lg" />}
              title={text.select}
            />
          </View>
        )}
        {selected && (
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{ gap: theme.spacing.lg, padding: theme.spacing.md }}
            keyboardShouldPersistTaps="handled"
          >
            {!wide && (
              <LumenButton
                intent="quiet"
                onPress={() => {
                  setSelected(null)
                }}
                style={{ alignSelf: 'flex-start' }}
              >
                {text.back}
              </LumenButton>
            )}
            <LumenText variant="title">{selected.name}</LumenText>
            {saved && <LumenStatusBar message={text.saved} tone="success" />}
            <LumenButton
              ref={editRef}
              onPress={() => {
                setDraft({ ...selected })

                setSaved(false)
              }}
            >
              {text.edit}
            </LumenButton>
            <LumenText>{selected.note}</LumenText>
            {state === 'success' ? (
              <LumenBarChart
                heading={text.chart}
                description={text.chartDescription}
                label={text.chart}
                summary={text.chartSummary}
                labels={text.chartLabels}
                series={[
                  {
                    id: 'activity',
                    label: text.series,
                    data: [3, 7, 4, 8, 5].map((y, index) => ({
                      x: String(index + 1),
                      xLabel: text.chartDays[index] ?? String(index + 1),
                      y
                    }))
                  }
                ]}
              />
            ) : (
              empty
            )}
          </ScrollView>
        )}
      </View>
      <LumenSheet
        title={text.edit}
        visible={draft !== null}
        onDismiss={() => {
          setDraft(null)
        }}
        dismissible={false}
        avoidKeyboard
        presentation="adaptive"
        safeAreaInsets={insets}
        initialFocusRef={inputRef}
        returnFocusRef={editRef}
        actions={
          <LumenButtonGroup>
            <LumenButton
              intent="quiet"
              onPress={() => {
                setDraft(null)
              }}
            >
              {text.cancel}
            </LumenButton>
            <LumenButton disabled={!cleanWorkspaceDraft(draft)} onPress={save}>
              {text.save}
            </LumenButton>
          </LumenButtonGroup>
        }
      >
        {draft && (
          <View style={{ gap: theme.spacing.lg, direction }}>
            <LumenFieldGroup label={text.name} required requiredLabel={text.required}>
              <LumenTextField
                ref={inputRef}
                accessibilityLabel={text.name}
                value={draft.name}
                onChangeText={name => {
                  setDraft({ ...draft, name })
                }}
              />
            </LumenFieldGroup>
            {!draft.name.trim() && (
              <LumenText accessibilityLiveRegion="polite" tone="danger">
                {text.invalid}
              </LumenText>
            )}
            <LumenTextarea
              label={text.note}
              value={draft.note}
              onChangeText={note => {
                setDraft({ ...draft, note })
              }}
            />
          </View>
        )}
      </LumenSheet>
      <LumenSheet
        title={text.settings}
        description={text.settingsDescription}
        closeLabel={text.done}
        visible={settingsVisible}
        onDismiss={() => {
          setSettingsVisible(false)
        }}
        presentation="adaptive"
        safeAreaInsets={insets}
        scrollable
        returnFocusRef={settingsRef}
        actions={
          <LumenButton
            onPress={() => {
              setSettingsVisible(false)
            }}
          >
            {text.done}
          </LumenButton>
        }
      >
        {settingsControls}
      </LumenSheet>
    </View>
  )
}
