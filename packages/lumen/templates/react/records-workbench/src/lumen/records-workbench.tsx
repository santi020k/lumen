import {
  Button,
  Card,
  Checkbox,
  type DataTableLayoutResult,
  type DataTableSavedView,
  DataTableSavedViews,
  DataTableView,
  type DataTableViewColumn,
  type DataTableViewState,
  Label,
  type LumenRecordCommand,
  type LumenReviewResult,
  RecordEditor,
  Stack,
  Table,
  TableCell
} from '@santi020k/lumen-react'
import { useRef, useState } from 'react'

export interface WorkbenchRecord {
  id: string
  revision: string
  name: string
  owner: string
}
export interface RecordsWorkbenchProps {
  rows: readonly WorkbenchRecord[]
  submit: (command: LumenRecordCommand) => Promise<LumenReviewResult>
  reconcile?: (command: LumenRecordCommand) => Promise<Exclude<LumenReviewResult, { status: 'uncertain' }>>
}

const sortDirection = (sort: { desc: boolean } | undefined) => {
  if (!sort) return 'none'

  return sort.desc ? 'descending' : 'ascending'
}

const tableWidth = (layout: DataTableLayoutResult | undefined): number => {
  if (!layout) return 570

  return layout.columnKeys.reduce((width, key) => width + Number(layout.style(key).width), 150)
}

// The record name keeps its title emphasis wherever the layout controls move its column.
const titleKey = 'name'
const columns: DataTableViewColumn<WorkbenchRecord>[] = [
  { key: 'name', label: 'Record', value: row => row.name, sortable: true, canHide: false },
  { key: 'owner', label: 'Owner', value: row => row.owner, sortable: true }
]

const fields = [
  { key: 'name', label: 'Record name', required: true, maxLength: 120 },
  { key: 'owner', label: 'Owner', required: true, maxLength: 120 }
]
const resetView: DataTableViewState = {
  search: '',
  filters: [],
  visibility: {},
  pagination: { pageIndex: 0, pageSize: 10 },
  sorting: [],
  density: 'comfortable'
}

/** A complete local composition. Host callbacks retain server revisions and persistence. */
export const RecordsWorkbench = ({ rows, submit, reconcile }: RecordsWorkbenchProps) => {
  const [state, setState] = useState<DataTableViewState>(resetView)
  const [views, setViews] = useState<DataTableSavedView[]>([])
  const [activeView, setActiveView] = useState<string | undefined>(undefined)
  const [editing, setEditing] = useState<{ record: WorkbenchRecord; field?: string } | undefined>(undefined)
  const refreshed = rows.find(row => row.id === editing?.record.id)
  const active = refreshed ?? editing?.record

  return (
    <Stack gap="group">
      <DataTableSavedViews
        views={views}
        state={state}
        activeId={activeView}
        resetState={resetView}
        onApply={(next, id) => {
          setState(next)

          setActiveView(id)
        }}
        onSave={(label, next) => {
          const id = crypto.randomUUID()

          setViews(current => [...current, { id, label, state: next }])

          setActiveView(id)
        }}
        onUpdate={(id, next) => {
          setViews(current => current.map(view => (view.id === id ? { ...view, state: next } : view)))
        }}
        onRemove={id => {
          setViews(current => current.filter(view => view.id !== id))

          setActiveView(undefined)
        }}
      />
      <DataTableView
        rows={rows}
        columns={columns}
        getRowId={row => row.id}
        label="Editable records"
        state={state}
        onStateChange={next => {
          setState(next)

          setActiveView(undefined)
        }}
        layout={{
          defaultState: { order: ['name', 'owner'], widths: { name: 240, owner: 180 }, pinned: { name: 'start' } }
        }}
      >
        {view => (
          <Table role="region" aria-label="Records" tabIndex={0} stickyHeader>
            <table style={{ tableLayout: 'fixed', width: tableWidth(view.layout) }}>
              <thead>
                <tr>
                  {(view.layout?.columnKeys ?? columns.map(column => column.key)).map(key => {
                    const column = columns.find(item => item.key === key)
                    const sort = view.state.sorting.find(item => item.id === key)

                    return (
                      <TableCell
                        header
                        key={key}
                        record={key === titleKey ? 'title' : undefined}
                        style={view.layout?.style(key)}
                        aria-sort={sortDirection(sort)}
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            view.toggleSort(key)
                          }}
                        >
                          {column?.label}
                        </Button>
                      </TableCell>
                    )
                  })}
                  <TableCell header style={{ width: 150 }}>
                    Actions
                  </TableCell>
                </tr>
              </thead>
              <tbody>
                {view.rows.map(row => (
                  <tr key={row.id}>
                    {(view.layout?.columnKeys ?? columns.map(column => column.key)).map(key => (
                      <TableCell
                        key={key}
                        record={key === titleKey ? 'title' : undefined}
                        style={view.layout?.style(key)}
                      >
                        <Button
                          type="button"
                          variant="ghost"
                          disabled={editing !== undefined}
                          aria-label={`Edit ${key} for ${row.name}`}
                          onClick={() => {
                            setEditing({ record: row, field: key })
                          }}
                        >
                          {key === 'name' ? row.name : row.owner}
                        </Button>
                      </TableCell>
                    ))}
                    <TableCell record="actions">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={editing !== undefined}
                        onClick={() => {
                          setEditing({ record: row })
                        }}
                      >
                        Edit record
                      </Button>
                    </TableCell>
                  </tr>
                ))}
              </tbody>
            </table>
          </Table>
        )}
      </DataTableView>
      {editing && active && (
        <Card>
          <RecordEditor
            available={refreshed !== undefined}
            key={`${active.id}:${editing.field ?? 'row'}`}
            record={{ id: active.id, revision: active.revision, values: { name: active.name, owner: active.owner } }}
            fields={fields.filter(field => editing.field === undefined || field.key === editing.field)}
            submit={submit}
            {...(reconcile ? { reconcile } : {})}
            label={`Edit ${active.name}`}
            onClose={() => {
              setEditing(undefined)
            }}
          />
        </Card>
      )}
    </Stack>
  )
}

const initialRows: WorkbenchRecord[] = [
  { id: 'research', revision: '1', name: 'Customer research', owner: 'Alex' },
  { id: 'design', revision: '1', name: 'Design review', owner: 'Sam' },
  { id: 'release', revision: '1', name: 'Release checklist', owner: 'Jordan' }
]

export const RecordsWorkbenchDemo = () => {
  const [rows, setRows] = useState(initialRows)
  const [failNext, setFailNext] = useState(false)
  const [unknownNext, setUnknownNext] = useState(false)
  const outcomesRef = useRef(new Set<string>())

  const submit = (command: LumenRecordCommand): Promise<LumenReviewResult> => {
    if (failNext) {
      setFailNext(false)

      return Promise.resolve({
        status: 'failure',
        message: 'Demonstration save rejected. Your draft is retained; retry when ready.'
      })
    }

    const row = rows.find(item => item.id === command.id)

    if (row?.revision !== command.expectedRevision)
      return Promise.resolve({ status: 'failure', message: 'The record revision changed. Reload before saving.' })

    setRows(current =>
      current.map(item =>
        item.id === command.id
          ? {
              ...item,
              revision: String(Number(item.revision) + 1),
              name: command.changes.name ?? item.name,
              owner: command.changes.owner ?? item.owner
            }
          : item
      )
    )

    outcomesRef.current.add(`${command.id}:${command.expectedRevision}`)

    if (unknownNext) {
      setUnknownNext(false)

      return Promise.resolve({
        status: 'uncertain',
        message: 'The acknowledgement was lost. Check save status to reconcile the result.'
      })
    }

    return Promise.resolve({ status: 'success' })
  }

  return (
    <Stack gap="group">
      <p>Illustrative records and saved views stay in memory for this demonstration.</p>
      <Label>
        <Checkbox
          checked={failNext}
          onChange={event => {
            setFailNext(event.currentTarget.checked)
          }}
        />
        Reject the next save to try recovery
      </Label>
      <Label>
        <Checkbox
          checked={unknownNext}
          onChange={event => {
            setUnknownNext(event.currentTarget.checked)
          }}
        />
        Simulate an unknown save result
      </Label>
      <RecordsWorkbench
        rows={rows}
        submit={submit}
        reconcile={command =>
          Promise.resolve(
            outcomesRef.current.has(`${command.id}:${command.expectedRevision}`)
              ? { status: 'success' }
              : { status: 'failure', message: 'The server confirms that this command was not applied.' }
          )
        }
      />
    </Stack>
  )
}
