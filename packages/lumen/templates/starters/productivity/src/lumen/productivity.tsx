import type { LumenKanbanMoveDetail } from '@santi020k/lumen-core'
import {
  Agenda,
  Alert,
  Badge,
  Breadcrumb,
  Button,
  Calendar,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Command,
  Empty,
  Input,
  KanbanBoard,
  KanbanColumn,
  Kbd,
  Label,
  PageHeader,
  Schedule,
  Stack,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  useKanban,
  useSchedule
} from '@santi020k/lumen-react'
import { useEffect, useRef, useState } from 'react'

/** Local fixtures only: every action changes in-memory state and calls no service. */
export type ColumnId = 'todo' | 'doing' | 'done'
export interface Task {
  id: string
  title: string
  column: ColumnId
}
export interface CalendarEvent {
  id: string
  title: string
  date: string
  hour: number
}
export interface CommandNode {
  id: string
  label: string
  /** Alt plus this key runs the command from anywhere in the app except text fields. */
  shortcut?: string
  children?: CommandNode[]
}

const columns: readonly { id: ColumnId; label: string }[] = [
  { id: 'todo', label: 'To do' },
  { id: 'doing', label: 'In progress' },
  { id: 'done', label: 'Done' }
]

const hours = [9, 11, 13, 15] as const

const isoDate = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

const initialTasks: Task[] = [
  { id: 'task-1', title: 'Draft onboarding copy', column: 'todo' },
  { id: 'task-2', title: 'Review keyboard paths', column: 'todo' },
  { id: 'task-3', title: 'Plan release notes', column: 'doing' },
  { id: 'task-4', title: 'Archive old sprint', column: 'done' }
]

const initialEvents = (date: string): CalendarEvent[] => [
  { id: 'event-1', title: 'Stand-up', date, hour: 9 },
  { id: 'event-2', title: 'Design review', date, hour: 13 }
]

const commandTree: CommandNode[] = [
  {
    id: 'create',
    label: 'Create',
    children: [
      { id: 'create-task', label: 'New task', shortcut: 'N' },
      { id: 'create-event', label: 'New event on the selected day', shortcut: 'E' }
    ]
  },
  {
    id: 'go',
    label: 'Go to',
    children: [
      { id: 'go-board', label: 'Board', shortcut: '1' },
      { id: 'go-schedule', label: 'Schedule', shortcut: '2' }
    ]
  },
  {
    id: 'board',
    label: 'Board actions',
    children: [
      { id: 'start-next', label: 'Start the next task' },
      { id: 'clear-done', label: 'Clear finished tasks' }
    ]
  }
]

/** Flattens the tree to runnable leaves whose path or label contains the query. */
const searchCommands = (nodes: readonly CommandNode[], query: string, path: readonly string[] = []) => {
  const needle = query.trim().toLowerCase()
  const results: { node: CommandNode; path: string[] }[] = []

  for (const node of nodes) {
    if (node.children) results.push(...searchCommands(node.children, query, [...path, node.label]))
    else if ([...path, node.label].join(' ').toLowerCase().includes(needle)) results.push({ node, path: [...path] })
  }

  return results
}

/** Alt types characters such as accents on many layouts, so shortcuts stay out of editable fields. */
const isEditable = (target: EventTarget | null): boolean =>
  target instanceof HTMLElement && (target.isContentEditable || target.closest('input, textarea, select') !== null)

const findShortcut = (key: string): CommandNode | undefined =>
  searchCommands(commandTree, '').find(({ node }) => node.shortcut?.toLowerCase() === key.toLowerCase())?.node

/** Applies a confirmed move; unknown items or columns leave the board unchanged. */
const moveTask = (tasks: readonly Task[], detail: LumenKanbanMoveDetail): Task[] => {
  const moving = tasks.find(task => task.id === detail.itemId)
  const column = columns.find(item => item.id === detail.toColumn)?.id

  if (!moving || !column) return [...tasks]

  const rest = tasks.filter(task => task.id !== detail.itemId)
  const moved = { ...moving, column }
  const index = detail.beforeId ? rest.findIndex(task => task.id === detail.beforeId) : -1

  return index < 0 ? [...rest, moved] : [...rest.slice(0, index), moved, ...rest.slice(index)]
}

const firstFreeHour = (events: readonly CalendarEvent[], date: string): number | undefined =>
  hours.find(hour => !events.some(event => event.date === date && event.hour === hour))

export const StarterApp = () => {
  const [today] = useState(() => isoDate(new Date()))
  const [tab, setTab] = useState('board')
  const [tasks, setTasks] = useState(initialTasks)
  const [events, setEvents] = useState(() => initialEvents(today))
  const [day, setDay] = useState(today)
  const [offline, setOffline] = useState(false)
  const [query, setQuery] = useState('')
  const [path, setPath] = useState<CommandNode[]>([])
  const [recent, setRecent] = useState<CommandNode[]>([])
  const [notice, setNotice] = useState('')
  const searchRef = useRef<HTMLInputElement>(null)
  const counter = useRef(10)

  const kanban = useKanban({
    onMoveRequest: detail => {
      const itemLabel = tasks.find(task => task.id === detail.itemId)?.title
      const columnLabel = columns.find(column => column.id === detail.toColumn)?.label
      const labels = { ...(itemLabel ? { itemLabel } : {}), ...(columnLabel ? { columnLabel } : {}) }

      // A simulated save: the board reports the outcome only after the app decides it.
      window.setTimeout(() => {
        if (offline) {
          kanban.reportMoveResult({ ...detail, ...labels, status: 'failed' })

          return
        }

        setTasks(current => moveTask(current, detail))

        kanban.reportMoveResult({ ...detail, ...labels, status: 'completed' })
      }, 250)
    }
  })

  const schedule = useSchedule({
    onChange: ({ eventId, slot }) => {
      const hour = Number(slot)

      if (!eventId || !hours.some(item => item === hour)) return

      setEvents(current => current.map(event => (event.id === eventId ? { ...event, date: day, hour } : event)))

      setNotice(`Event moved to ${hour}:00.`)
    }
  })

  const remember = (node: CommandNode) => {
    setRecent(current => [node, ...current.filter(item => item.id !== node.id)].slice(0, 5))

    setQuery('')

    setPath([])
  }

  const run = (node: CommandNode) => {
    counter.current += 1

    const id = counter.current

    switch (node.id) {
      case 'create-task':
        setTasks(current => [...current, { id: `task-${id}`, title: `New task ${id}`, column: 'todo' }])

        setTab('board')

        break
      case 'create-event': {
        const hour = firstFreeHour(events, day)

        setTab('schedule')

        if (hour === undefined) {
          setNotice('No free slots on the selected day. Choose another day.')

          remember(node)

          return
        }

        setEvents(current => [...current, { id: `event-${id}`, title: 'Focus block', date: day, hour }])

        break
      }
      case 'go-board':
      case 'go-schedule':
        setTab(node.id === 'go-board' ? 'board' : 'schedule')

        break
      case 'start-next': {
        const next = tasks.find(task => task.column === 'todo')

        if (!next) {
          setNotice('Nothing left to start.')

          remember(node)

          return
        }

        setTasks(current => current.map(task => (task.id === next.id ? { ...task, column: 'doing' } : task)))

        break
      }
      case 'clear-done':
        setTasks(current => current.filter(task => task.column !== 'done'))

        break
      default:
        return
    }

    setNotice(`${node.label}: done.`)

    remember(node)
  }

  // The listener reads the latest render through a ref, so it subscribes once.
  const runRef = useRef(run)

  useEffect(() => {
    runRef.current = run
  })

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()

        searchRef.current?.focus()

        return
      }

      const node =
        event.altKey && !event.metaKey && !event.ctrlKey && !event.isComposing && !isEditable(event.target)
          ? findShortcut(event.code.replace(/^(Key|Digit)/, ''))
          : undefined

      if (node) {
        event.preventDefault()

        runRef.current(node)
      }
    }

    window.addEventListener('keydown', onKey)

    return () => {
      window.removeEventListener('keydown', onKey)
    }
  }, [])

  const level = path.at(-1)?.children ?? commandTree
  const results = query.trim() ? searchCommands(commandTree, query).map(result => result.node) : level
  const dayEvents = events.filter(event => event.date === day).sort((a, b) => a.hour - b.hour)

  const choose = (node: CommandNode) => {
    if (node.children) {
      setPath([...path, node])

      setQuery('')
    } else run(node)
  }

  return (
    <main className="starter-app">
      <Stack gap="section">
        <PageHeader
          title="Productivity workspace"
          description="Plan work, schedule time and run commands. Everything stays in memory on this device."
          actions={
            <Label>
              <Switch
                checked={offline}
                onChange={event => {
                  setOffline(event.currentTarget.checked)
                }}
              />{' '}
              Simulate failed saves
            </Label>
          }
        />
        <p role="status">{notice}</p>
        <Card aria-label="Command center">
          <CardHeader>
            <CardTitle>Command center</CardTitle>
          </CardHeader>
          <CardContent>
            <Stack gap="group">
              <Breadcrumb aria-label="Command path">
                <ol>
                  <li>
                    <Button
                      variant="link"
                      onClick={() => {
                        setPath([])
                      }}
                    >
                      All commands
                    </Button>
                  </li>
                  {path.map((node, index) => (
                    <li key={node.id}>
                      <Button
                        variant="link"
                        onClick={() => {
                          setPath(path.slice(0, index + 1))
                        }}
                      >
                        {node.label}
                      </Button>
                    </li>
                  ))}
                </ol>
              </Breadcrumb>
              <Command>
                <Label htmlFor="starter-command-search">
                  Search commands <Kbd>Ctrl</Kbd> <Kbd>K</Kbd>
                </Label>
                <Input
                  ref={searchRef}
                  id="starter-command-search"
                  type="search"
                  placeholder="Search commands…"
                  aria-describedby="starter-command-hint"
                  value={query}
                  onChange={event => {
                    setQuery(event.currentTarget.value)
                  }}
                  onKeyDown={event => {
                    if (event.key === 'Backspace' && !query && path.length > 0) {
                      event.preventDefault()

                      setPath(path.slice(0, -1))
                    }

                    const first = results[0]

                    if (event.key === 'Enter' && first) {
                      event.preventDefault()

                      choose(first)
                    }
                  }}
                />
                <p id="starter-command-hint">
                  Enter runs the first match. Backspace in an empty field goes up a level.
                </p>
                {results.map(node => (
                  <button
                    key={node.id}
                    data-ui-command-item
                    type="button"
                    onClick={() => {
                      choose(node)
                    }}
                  >
                    {node.children ? `${node.label} ›` : node.label}
                    {node.shortcut && (
                      <span>
                        <Kbd>Alt</Kbd> <Kbd>{node.shortcut}</Kbd>
                      </span>
                    )}
                  </button>
                ))}
                {results.length === 0 && <p role="status">No matching commands. Try another search.</p>}
              </Command>
              <section aria-labelledby="starter-recent">
                <strong id="starter-recent">Recent actions</strong>
                {recent.length === 0 ? (
                  <p>Commands you run appear here.</p>
                ) : (
                  <Stack direction="horizontal" gap="related" wrap>
                    {recent.map(node => (
                      <Button
                        key={node.id}
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          run(node)
                        }}
                      >
                        {node.label}
                      </Button>
                    ))}
                  </Stack>
                )}
              </section>
            </Stack>
          </CardContent>
        </Card>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList aria-label="Workspace views">
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger value="schedule">Schedule</TabsTrigger>
          </TabsList>
          <TabsPanel value="board">
            <Stack gap="group">
              {offline && (
                <Alert variant="warning">
                  <strong>Saves are failing.</strong>
                  <p>Moves are reported as failed and cards stay where they were.</p>
                </Alert>
              )}
              <p>Drag a card, or focus its Move button and press the left or right arrow key.</p>
              <KanbanBoard aria-label="Task board">
                {columns.map(column => {
                  const items = tasks.filter(task => task.column === column.id)

                  return (
                    <KanbanColumn
                      key={column.id}
                      value={column.id}
                      {...kanban.getColumnProps(column.id, { 'aria-label': column.label })}
                    >
                      <h3>
                        {column.label} <Badge variant="secondary">{items.length}</Badge>
                      </h3>
                      {items.map(task => (
                        <article key={task.id} {...kanban.getItemProps(task.id, { 'aria-label': task.title })}>
                          <span>{task.title}</span>
                          <Button
                            size="sm"
                            variant="ghost"
                            {...kanban.getHandleProps(task.id, { 'aria-label': `Move ${task.title}` })}
                          >
                            Move
                          </Button>
                        </article>
                      ))}
                      {items.length === 0 && <p>No tasks.</p>}
                    </KanbanColumn>
                  )
                })}
                <span {...kanban.liveRegionProps} />
              </KanbanBoard>
            </Stack>
          </TabsPanel>
          <TabsPanel value="schedule">
            <Stack direction="horizontal" gap="section" wrap>
              <Calendar aria-label="Choose a day" value={day} onValueChange={setDay} />
              <Stack gap="group">
                <Schedule aria-label={`Schedule for ${day}`}>
                  <div data-ui-schedule-grid>
                    {hours.map(hour => {
                      const slotEvents = dayEvents.filter(event => event.hour === hour)

                      // Schedule moves dropped nodes itself; a key per content lets React remount the slot.
                      return (
                        <section
                          key={`${hour}:${slotEvents.map(event => event.id).join(',')}`}
                          {...schedule.getSlotProps(String(hour), { 'aria-label': `${hour}:00` })}
                        >
                          <strong>{hour}:00</strong>
                          {slotEvents.map(event => (
                            <article key={event.id} {...schedule.getEventProps(event.id)}>
                              {event.title}
                            </article>
                          ))}
                        </section>
                      )
                    })}
                  </div>
                </Schedule>
                <Agenda aria-label="Agenda">
                  {dayEvents.length === 0 ? (
                    <Empty>
                      <h3>Nothing scheduled</h3>
                      <p>Press Alt and E, or use the command center, to add an event.</p>
                    </Empty>
                  ) : (
                    <ol>
                      {dayEvents.map(event => {
                        const later = hours.find(
                          hour => hour > event.hour && !dayEvents.some(item => item.hour === hour)
                        )

                        return (
                          <li key={event.id}>
                            <strong>{event.title}</strong>
                            <span>{event.hour}:00</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              disabled={later === undefined}
                              aria-label={`Move ${event.title} later`}
                              onClick={() => {
                                if (later !== undefined) schedule.emitChange({ eventId: event.id, slot: String(later) })
                              }}
                            >
                              Later
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Remove ${event.title}`}
                              onClick={() => {
                                setEvents(current => current.filter(item => item.id !== event.id))
                              }}
                            >
                              Remove
                            </Button>
                          </li>
                        )
                      })}
                    </ol>
                  )}
                </Agenda>
              </Stack>
            </Stack>
          </TabsPanel>
        </Tabs>
      </Stack>
    </main>
  )
}
