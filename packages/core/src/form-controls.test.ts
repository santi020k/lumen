// @vitest-environment jsdom
// cspell:words josé maría मीरा
import { afterEach, describe, expect, test as it, vi } from 'vitest'

import { blockLumenDisabledFileDrag, dropLumenFiles, filterLumenAcceptedFiles } from './accepted-files.js'
import { syncLumenDateRangeBounds } from './date-range-bounds.js'
import { insertLumenMention, matchLumenMention } from './mentions.js'

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.replaceChildren()
})

const createInput = (attributes: Record<string, string>): HTMLInputElement => {
  const input = document.createElement('input')

  for (const [name, value] of Object.entries(attributes)) input.setAttribute(name, value)

  document.body.append(input)

  return input
}

const bounds = (input: HTMLInputElement) => [input.getAttribute('min'), input.getAttribute('max')]

describe('date range bounds', () => {
  it('limits each date by the other one and clears the limit with it', () => {
    const start = createInput({ type: 'date' })
    const end = createInput({ type: 'date' })

    start.value = '2027-03-10'
    syncLumenDateRangeBounds(start, end)
    expect(bounds(end)).toEqual(['2027-03-10', null])
    expect(bounds(start)).toEqual([null, null])

    start.value = ''
    syncLumenDateRangeBounds(start, end)
    expect(bounds(end)).toEqual([null, null])
  })

  it('keeps the limits the page set, using whichever is tighter', () => {
    const start = createInput({ max: '2027-12-31', min: '2027-01-01', type: 'date' })
    const end = createInput({ max: '2027-12-31', min: '2027-01-01', type: 'date' })

    start.value = '2027-03-10'
    end.value = '2027-04-02'
    syncLumenDateRangeBounds(start, end)
    expect(bounds(start)).toEqual(['2027-01-01', '2027-04-02'])
    expect(bounds(end)).toEqual(['2027-03-10', '2027-12-31'])

    start.value = ''
    end.value = ''
    syncLumenDateRangeBounds(start, end)
    expect(bounds(start)).toEqual(['2027-01-01', '2027-12-31'])
    expect(bounds(end)).toEqual(['2027-01-01', '2027-12-31'])
  })

  it('adopts a limit the page changes later', () => {
    const start = createInput({ type: 'date' })
    const end = createInput({ min: '2027-01-01', type: 'date' })

    start.value = '2027-03-10'
    syncLumenDateRangeBounds(start, end)
    end.min = '2027-05-01'
    syncLumenDateRangeBounds(start, end)
    expect(end.min).toBe('2027-05-01')

    start.value = ''
    syncLumenDateRangeBounds(start, end)
    expect(end.min).toBe('2027-05-01')
  })
})

describe('accepted files', () => {
  const photo = new File(['a'], 'photo.PNG', { type: 'image/png' })
  const report = new File(['b'], 'report.pdf', { type: 'application/pdf' })
  const unknown = new File(['c'], 'model.xyz')

  it('matches extensions, wildcards and exact types like the file picker', () => {
    const files = [photo, report, unknown]

    expect(filterLumenAcceptedFiles(files, '')).toEqual(files)
    expect(filterLumenAcceptedFiles(files, '.png, .PDF')).toEqual([photo, report])
    expect(filterLumenAcceptedFiles([photo, report], 'image/*')).toEqual([photo])
    expect(filterLumenAcceptedFiles([photo, report], 'application/pdf')).toEqual([report])
    // Without a type the browser can't tell, so the server decides.
    expect(filterLumenAcceptedFiles([unknown], 'image/*')).toEqual([unknown])
    expect(filterLumenAcceptedFiles([unknown], '.png')).toEqual([])
  })

  const createFileList = (files: File[]): FileList =>
    Object.assign([...files], { item: (index: number) => files[index] ?? null })

  const createUpload = (attributes: Record<string, string>) => {
    const input = createInput({ type: 'file', ...attributes })
    const events: string[] = []
    let selected = createFileList([])

    Object.defineProperty(input, 'files', {
      get: () => selected,
      set: (files: FileList) => {
        selected = files
      }
    })
    input.addEventListener('input', () => events.push('input'))
    input.addEventListener('change', () => events.push('change'))

    return { events, input, names: () => [...selected].map(file => file.name) }
  }

  it('leaves out files that accept excludes and reports them', () => {
    vi.stubGlobal(
      'DataTransfer',
      class {
        #files: File[] = []

        items = { add: (file: File) => this.#files.push(file) }

        get files() {
          return createFileList(this.#files)
        }
      }
    )

    const upload = createUpload({ accept: 'image/*', multiple: '' })

    expect(dropLumenFiles(upload.input, createFileList([photo, report]))).toEqual({ applied: true, rejected: true })
    expect(upload.names()).toEqual(['photo.PNG'])
    expect(upload.events).toEqual(['input', 'change'])

    expect(dropLumenFiles(upload.input, createFileList([report]))).toEqual({ applied: false, rejected: true })
    expect(upload.names()).toEqual(['photo.PNG'])
    expect(upload.events).toEqual(['input', 'change'])
  })

  it('ignores drops on a disabled upload without letting the browser open the file', () => {
    const upload = createUpload({ disabled: '' })
    const drag = new Event('dragover', { cancelable: true })
    const dataTransfer = { dropEffect: 'copy', types: ['Files'] }

    Object.defineProperty(drag, 'dataTransfer', { value: dataTransfer })

    expect(blockLumenDisabledFileDrag(upload.input, drag as DragEvent)).toBe(true)
    expect(drag.defaultPrevented).toBe(true)
    expect(dataTransfer.dropEffect).toBe('none')
    expect(dropLumenFiles(upload.input, createFileList([photo]))).toEqual({ applied: false, rejected: false })
  })
})

describe('mentions', () => {
  const match = (text: string, trigger = '@') => matchLumenMention(text, text.length, trigger)

  it('finds the mention at the caret in any script', () => {
    expect(match('Hi @')).toEqual({ query: '', start: 3 })
    expect(match('Hi @josé')).toEqual({ query: 'josé', start: 3 })
    expect(match('(@ana-maría_2')).toEqual({ query: 'ana-maría_2', start: 1 })
    expect(match('@मीरा')).toEqual({ query: 'मीरा', start: 0 })
    expect(match('你好@小明')).toEqual({ query: '小明', start: 2 })
    expect(match('#𝒜lpha', '#')).toEqual({ query: '𝒜lpha', start: 0 })
    expect(matchLumenMention('Hi @ana and more', 7, '@')).toEqual({ query: 'ana', start: 3 })
  })

  it('stays closed without a trigger, after a space and inside an email address', () => {
    expect(match('Hi ana')).toBeUndefined()
    expect(match('@ana ')).toBeUndefined()
    expect(match('write to ana@example')).toBeUndefined()
    expect(match('@ana', '')).toBeUndefined()
  })

  it('replaces the typed text and keeps what follows the caret', () => {
    expect(insertLumenMention('Hi @jos, thanks', 7, '@', 'josé')).toEqual({ caret: 9, text: 'Hi @josé , thanks' })
    expect(insertLumenMention('No mention', 10, '@', 'ana')).toEqual({ caret: 10, text: 'No mention' })
  })

  it('scans long text in linear time', () => {
    const started = performance.now()

    expect(match(`@${'a'.repeat(200_000)}`)?.query).toHaveLength(200_000)
    expect(match('a'.repeat(200_000))).toBeUndefined()
    expect(match('@'.repeat(200_000))).toEqual({ query: '', start: 199_999 })
    expect(performance.now() - started).toBeLessThan(2000)
  })
})
