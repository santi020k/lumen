import { lumenButtonPresets as buttons } from '@santi020k/lumen-core'
import {
  Alert,
  AmountField,
  BarChart,
  Button,
  Card,
  Empty,
  Field,
  Form,
  Label,
  RadioGroup,
  Stat,
  StatLabel,
  StatValue,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow
} from '@santi020k/lumen-react'
import { SelectField, TextField } from '@santi020k/lumen-react/form-controls'
import { type SubmitEvent, useState } from 'react'

interface Transaction {
  /** Signed integer cents: no floating-point arithmetic touches stored money. */
  cents: number
  category: string
  date: string
  description: string
  id: string
}

const categories = ['Income', 'Housing', 'Groceries', 'Transport', 'Software', 'Other']
const categoryOptions = categories.map(value => ({ label: value, value }))
const filterOptions = [{ label: 'All categories', value: 'all' }, ...categoryOptions]

const locales = [
  { label: 'English (United States)', value: 'en-US' },
  { label: 'Deutsch (Deutschland)', value: 'de-DE' },
  { label: 'Español (Colombia)', value: 'es-CO' },
  { label: 'हिन्दी (भारत)', value: 'hi-IN' }
]

const seed: Transaction[] = [
  { cents: 520000, category: 'Income', date: '2026-10-01', description: 'Salary', id: 't1' },
  { cents: -180000, category: 'Housing', date: '2026-10-03', description: 'Rent', id: 't2' },
  { cents: -24315, category: 'Groceries', date: '2026-10-09', description: 'Market Hall', id: 't3' },
  { cents: 520000, category: 'Income', date: '2026-11-01', description: 'Salary', id: 't4' },
  { cents: -180000, category: 'Housing', date: '2026-11-03', description: 'Rent', id: 't5' },
  { cents: -4999, category: 'Software', date: '2026-11-12', description: 'Design tools', id: 't6' },
  { cents: -6240, category: 'Transport', date: '2026-11-20', description: 'Transit pass', id: 't7' },
  { cents: 535000, category: 'Income', date: '2026-12-01', description: 'Salary', id: 't8' },
  { cents: -180000, category: 'Housing', date: '2026-12-03', description: 'Rent', id: 't9' },
  { cents: -31872, category: 'Groceries', date: '2026-12-14', description: 'Holiday groceries', id: 't10' }
]

const maxAmount = '999999999.99'

/** Converts a complete ASCII decimal from AmountField to integer cents without floating point. */
const decimalToCents = (value: string): number | undefined => {
  const match = /^([0-9]{1,9})(?:\.([0-9]{1,2}))?$/u.exec(value)

  if (!match) return undefined

  return Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'))
}

const centsToDecimal = (cents: number): string => {
  const absolute = Math.abs(cents)

  return `${cents < 0 ? '-' : ''}${Math.floor(absolute / 100)}.${String(absolute % 100).padStart(2, '0')}`
}

/** Quotes every cell and defuses spreadsheet formulas in text cells. */
const csvText = (value: string): string => {
  const safe = /^[=+\-@\t\r]/u.test(value) ? `'${value}` : value

  return `"${safe.replaceAll('"', '""')}"`
}

const toCsv = (rows: readonly Transaction[]): string =>
  [
    'Date,Description,Category,Amount (USD)',
    ...rows.map(row =>
      [csvText(row.date), csvText(row.description), csvText(row.category), `"${centsToDecimal(row.cents)}"`].join(',')
    )
  ].join('\r\n')

/** Today's date in the person's local calendar, as an ISO `YYYY-MM-DD` string. */
const localIsoDate = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

interface Draft {
  amount: string
  category: string
  date: string
  description: string
  kind: 'expense' | 'income'
}
type DraftErrors = Partial<Record<'amount' | 'category' | 'date' | 'description', string>>

const createDraft = (date: string): Draft => ({ amount: '', category: '', date, description: '', kind: 'expense' })

export const StarterApp = () => {
  const [today] = useState(() => localIsoDate(new Date()))
  const [locale, setLocale] = useState('en-US')
  const [transactions, setTransactions] = useState<Transaction[]>(seed)
  const [filter, setFilter] = useState('all')
  const [draft, setDraft] = useState<Draft>(() => createDraft(today))
  const [errors, setErrors] = useState<DraftErrors>({})
  const [removed, setRemoved] = useState<{ index: number; item: Transaction } | undefined>()
  const [exportError, setExportError] = useState('')
  const [status, setStatus] = useState('')
  const [nextId, setNextId] = useState(seed.length + 1)

  const currency = new Intl.NumberFormat(locale, { currency: 'USD', style: 'currency' })
  const formatCents = (cents: number) => currency.format(cents / 100)
  const monthFormat = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC', year: 'numeric' })
  const dateFormat = new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' })
  const toDate = (iso: string) => new Date(`${iso}T00:00:00Z`)

  const visible = transactions
    .filter(item => filter === 'all' || item.category === filter)
    .sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id))
  const income = visible.reduce((sum, item) => sum + Math.max(item.cents, 0), 0)
  const spending = visible.reduce((sum, item) => sum + Math.min(item.cents, 0), 0)

  const months = [...new Set(visible.map(item => item.date.slice(0, 7)))].sort()
  const monthTotal = (month: string, sign: 1 | -1) =>
    visible
      .filter(item => item.date.startsWith(month) && Math.sign(item.cents) === sign)
      .reduce((sum, item) => sum + Math.abs(item.cents), 0) / 100
  const series = [
    { id: 'income', label: 'Income', sign: 1 as const, tone: 'success' as const },
    { id: 'spending', label: 'Spending', sign: -1 as const, tone: 'danger' as const }
  ].map(({ sign, ...rest }) => ({
    ...rest,
    data: months.map(month => {
      const y = monthTotal(month, sign)

      return { label: currency.format(y), x: monthFormat.format(toDate(`${month}-01`)), y }
    })
  }))

  const reset = () => {
    setLocale('en-US')
    setTransactions(seed)
    setFilter('all')
    setDraft(createDraft(today))
    setErrors({})
    setRemoved(undefined)
    setExportError('')
    setNextId(seed.length + 1)
    setStatus('Demo reset to the sample ledger.')
  }

  const addTransaction = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault()

    const cents = decimalToCents(draft.amount)
    const nextErrors: DraftErrors = {}

    if (!draft.description.trim() || draft.description.length > 80)
      nextErrors.description = 'Use 1 to 80 characters for the description.'

    if (!draft.category) nextErrors.category = 'Choose a category.'

    if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/u.test(draft.date) || draft.date > today)
      nextErrors.date = 'Enter a date on or before today.'

    if (cents === undefined || cents === 0) nextErrors.amount = 'Enter an amount greater than zero, up to two decimals.'

    setErrors(nextErrors)

    const firstError = Object.keys(nextErrors)[0]

    if (firstError || cents === undefined) {
      if (firstError) document.getElementById(`finance-${firstError}`)?.focus()

      return
    }

    const item: Transaction = {
      cents: draft.kind === 'expense' ? -cents : cents,
      category: draft.category,
      date: draft.date,
      description: draft.description.trim(),
      id: `t${nextId}`
    }

    setTransactions(current => [...current, item])
    setNextId(id => id + 1)
    setDraft({ ...createDraft(today), kind: draft.kind })
    setStatus(`Added ${item.description}, ${formatCents(item.cents)}.`)
  }

  const removeTransaction = (id: string) => {
    const index = transactions.findIndex(item => item.id === id)
    const item = transactions[index]

    if (!item) return

    setTransactions(current => current.filter(entry => entry.id !== id))
    setRemoved({ index, item })
    setStatus(`Deleted ${item.description}.`)
    // The focused row is gone; move to Undo so the next step is one key away.
    requestAnimationFrame(() => document.getElementById('finance-undo')?.focus())
  }

  const undoRemove = () => {
    if (!removed) return

    const { index, item } = removed

    setTransactions(current => [...current.slice(0, index), item, ...current.slice(index)])
    setStatus(`Restored ${item.description}.`)
    setRemoved(undefined)
    // A filter may hide the restored row; fall back to the ledger heading.
    requestAnimationFrame(() =>
      (document.getElementById(`finance-delete-${item.id}`) ?? document.getElementById('finance-list'))?.focus()
    )
  }

  const exportCsv = () => {
    setExportError('')

    if (visible.length === 0) {
      setExportError('There are no transactions to export. Clear the filter or add one first.')

      return
    }

    try {
      // A byte order mark lets spreadsheet apps read non-ASCII descriptions as UTF-8.
      const url = URL.createObjectURL(
        new Blob([String.fromCodePoint(0xfeff), toCsv(visible)], { type: 'text/csv;charset=utf-8' })
      )
      const link = document.createElement('a')

      link.href = url
      link.download = `transactions-${filter === 'all' ? 'all' : filter.toLowerCase()}.csv`
      link.click()
      window.setTimeout(() => {
        URL.revokeObjectURL(url)
      }, 0)
      setStatus(`Exported ${visible.length} transactions as CSV.`)
    } catch {
      setExportError('The browser blocked the download. Allow downloads for this page and try again.')
    }
  }

  return (
    <div className="starter-app" data-starter="finance">
      <header className="starter-app__header">
        <strong>Northwind Ledger</strong>
        <SelectField label="Number format" name="locale" onValueChange={setLocale} options={locales} value={locale} />
        <Button onClick={reset} variant="ghost">
          Reset demo
        </Button>
      </header>
      <p aria-live="polite" className="starter-app__status" role="status">
        {status}
      </p>

      <main className="starter-app__main">
        <h1>Transactions</h1>

        <section aria-label="Totals" className="starter-app__stats">
          <Stat>
            <StatLabel>Income</StatLabel>
            <StatValue>{formatCents(income)}</StatValue>
          </Stat>
          <Stat>
            <StatLabel>Spending</StatLabel>
            <StatValue>{formatCents(Math.abs(spending))}</StatValue>
          </Stat>
          <Stat>
            <StatLabel>Net</StatLabel>
            <StatValue>{formatCents(income + spending)}</StatValue>
          </Stat>
        </section>

        <Card as="section" aria-label="Monthly cash flow">
          <BarChart
            description="Income and spending per month for the current filter."
            formatValue={value => currency.format(value)}
            heading="Monthly cash flow"
            series={series}
            showLegend
            showTable
          />
        </Card>

        <Card as="section" aria-labelledby="finance-add">
          <h2 id="finance-add">Add a transaction</h2>
          <Form preset="default" className="starter-app__form" noValidate onSubmit={addTransaction}>
            <TextField
              error={errors.description}
              label="Description"
              required
              name="description"
              id="finance-description"
              maxLength={80}
              onChange={event => {
                setDraft({ ...draft, description: event.currentTarget.value })
              }}
              value={draft.description}
            />
            <SelectField
              error={errors.category}
              label="Category"
              required
              name="category"
              id="finance-category"
              onValueChange={category => {
                setDraft({ ...draft, category })
              }}
              options={categoryOptions}
              placeholder="Choose a category"
              value={draft.category}
            />
            <TextField
              error={errors.date}
              label="Date"
              required
              name="date"
              id="finance-date"
              max={today}
              onChange={event => {
                setDraft({ ...draft, date: event.currentTarget.value })
              }}
              type="date"
              value={draft.date}
            />
            <Field error={errors.amount} hint="Formatted for the selected locale." label="Amount (USD)" required>
              <AmountField
                currencyPrefix="$"
                id="finance-amount"
                locale={locale}
                max={maxAmount}
                onValueChange={amount => {
                  setDraft(current => ({ ...current, amount }))
                }}
                value={draft.amount}
              />
            </Field>
            <RadioGroup>
              <legend>Type</legend>
              {(['expense', 'income'] as const).map(kind => (
                <Label key={kind}>
                  <input
                    checked={draft.kind === kind}
                    name="kind"
                    onChange={() => {
                      setDraft({ ...draft, kind })
                    }}
                    type="radio"
                    value={kind}
                  />
                  {kind === 'expense' ? 'Expense' : 'Income'}
                </Label>
              ))}
            </RadioGroup>
            <Button type="submit">Add transaction</Button>
          </Form>
        </Card>

        <section aria-labelledby="finance-list" className="starter-app__ledger">
          <div className="starter-app__toolbar">
            <h2 id="finance-list" tabIndex={-1}>
              Ledger
            </h2>
            <SelectField
              label="Category"
              name="filter"
              onValueChange={setFilter}
              options={filterOptions}
              value={filter}
            />
            <Button onClick={exportCsv} variant="outline">
              Export CSV
            </Button>
          </div>
          {exportError && (
            <Alert role="alert" variant="destructive">
              <strong>Export failed</strong>
              <p>{exportError}</p>
            </Alert>
          )}
          {removed && (
            <Alert role="status">
              <p>{removed.item.description} was deleted.</p>
              <Button id="finance-undo" onClick={undoRemove} {...buttons.compact}>
                Undo
              </Button>
            </Alert>
          )}
          {visible.length === 0 ? (
            <Empty>
              <h3>No transactions</h3>
              <p>Nothing matches this category yet.</p>
              <Button
                onClick={() => {
                  setFilter('all')
                }}
                variant="outline"
              >
                Show all categories
              </Button>
            </Empty>
          ) : (
            <Table aria-label="Transactions" layout="records">
              <table>
                <TableHeader>
                  <TableRow>
                    <TableCell header>Date</TableCell>
                    <TableCell header record="title">
                      Description
                    </TableCell>
                    <TableCell header>Category</TableCell>
                    <TableCell header numeric>
                      Amount
                    </TableCell>
                    <TableCell header>Actions</TableCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map(item => (
                    <TableRow key={item.id}>
                      <TableCell record="meta">
                        <time dateTime={item.date}>{dateFormat.format(toDate(item.date))}</time>
                      </TableCell>
                      <TableCell record="title">{item.description}</TableCell>
                      <TableCell>{item.category}</TableCell>
                      <TableCell numeric record="trailing">
                        {formatCents(item.cents)}
                      </TableCell>
                      <TableCell record="actions">
                        <Button
                          aria-label={`Delete ${item.description}`}
                          id={`finance-delete-${item.id}`}
                          onClick={() => {
                            removeTransaction(item.id)
                          }}
                          {...buttons.compactGhost}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </table>
            </Table>
          )}
        </section>
      </main>
    </div>
  )
}
