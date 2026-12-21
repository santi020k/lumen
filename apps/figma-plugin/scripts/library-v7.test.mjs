import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import { Script } from 'node:vm'

// Exercise the standalone Figma entry point without exposing a module in the exporter.
const installer = new Script(await readFile(new URL('../library-v7/code.js', import.meta.url), 'utf8'))
const foundationNames = new Map([
  ['3:3', 'color/canvas'],
  ['3:4', 'color/surface'],
  ['3:7', 'color/line'],
  ['3:8', 'color/ink'],
  ['3:9', 'color/ink-soft'],
  ['3:13', 'color/brand-soft'],
  ['3:37', 'radius/lg'],
  ['596:337', 'space/sm'],
  ['596:339', 'space/lg'],
  ['596:340', 'space/xl'],
  ['596:341', 'space/2xl']
])
const keys = ['a'.repeat(40), 'b'.repeat(40), 'c'.repeat(40)]

const fixture = (componentKeys = keys) => {
  const created = []
  let nextKey = 0
  const makeNode = (type, id, name) => ({
    type,
    id,
    name,
    children: [],
    paddingLeft: 0,
    paddingRight: 0,
    appendChild(child) {
      child.remove()
      child.parent = this
      child.removed = false
      this.children.push(child)
    },
    remove() {
      if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this)
      this.parent = null
      this.removed = true
    },
    findAll(predicate) {
      return this.children.flatMap(child => [...(predicate(child) ? [child] : []), ...child.findAll(predicate)])
    },
    resize(width, height) {
      this.width = width
      this.height = height
    },
    setBoundVariable(field, variable) {
      assert.ok(variable, field)
    },
    setTextStyleIdAsync: async style => assert.ok(style),
    addComponentProperty: property => `${property}#1`
  })
  const page = makeNode('PAGE', '51:2', 'Messaging and Layout')
  const parent = makeNode('FRAME', '51:3', 'Messaging and Layout / Page')
  parent.layoutMode = 'VERTICAL'
  parent.primaryAxisSizingMode = 'AUTO'
  page.appendChild(parent)
  const swipeCard = makeNode('COMPONENT', '754:1221', 'SwipeCard')
  swipeCard.remote = false
  swipeCard.key = 'c20dfd98dcb823d390134fea28d0d9df6fc0c7a9'
  parent.appendChild(swipeCard)
  const create = type => {
    const node = makeNode(type, `created:${created.length}`, '')
    if (type === 'COMPONENT') node.key = componentKeys[nextKey++]
    created.push(node)
    page.appendChild(node)
    return node
  }
  const figma = {
    getNodeByIdAsync: async id => [page, parent, swipeCard].find(node => node.id === id),
    setCurrentPageAsync: async target => assert.equal(target, page),
    variables: {
      getVariableByIdAsync: async id => ({ name: foundationNames.get(id.slice('VariableID:'.length)) }),
      setBoundVariableForPaint: paint => paint
    },
    getLocalTextStylesAsync: async () =>
      ['Doc/eyebrow', 'Doc/card-title', 'Doc/body', 'UI/body-md'].map(name => ({
        name,
        id: name,
        fontName: { family: 'Inter', style: 'Regular' }
      })),
    loadFontAsync: async font => assert.equal(font.family, 'Inter'),
    createFrame: () => create('FRAME'),
    createComponent: () => create('COMPONENT'),
    createText: () => create('TEXT'),
    viewport: { scrollAndZoomIntoView: nodes => assert.equal(nodes[0].parent, parent) }
  }
  const run = async () => {
    const outcome = {}
    figma.showUI = (html, options) => {
      outcome.title = options.title
      outcome.report = JSON.parse(html.split('<textarea readonly>')[1].split('</textarea>')[0])
    }
    figma.closePlugin = message => {
      outcome.message = message
    }
    await installer.runInNewContext({ figma, Error })
    return outcome
  }
  return { figma, page, parent, swipeCard, created, run }
}

const restrictFileKey = figma => {
  Object.defineProperty(figma, 'fileKey', {
    get() {
      throw new Error('Private API unavailable.')
    }
  })
}

test('a restricted file key still requires the observed source nodes and local component key', async () => {
  for (const [node, field, value, expected] of [
    ['page', 'name', 'Other page', /Library source/u],
    ['parent', 'layoutMode', 'NONE', /Layout frame/u],
    ['swipeCard', 'remote', true, /SwipeCard key/u],
    ['swipeCard', 'key', 'e'.repeat(40), /SwipeCard key/u]
  ]) {
    const source = fixture()
    restrictFileKey(source.figma)
    source[node][field] = value
    assert.match((await source.run()).message, expected)
    assert.equal(source.created.length, 0)
  }
  const source = fixture()
  source.figma.fileKey = 'different-file'
  assert.match((await source.run()).message, /canonical Lumen UI Library/u)
  assert.equal(source.created.length, 0)
})

test('installs once with restricted access and reports only the three observed keys for review', async () => {
  const { figma, created, run } = fixture()
  restrictFileKey(figma)
  const { report, message, title } = await run()
  assert.equal(title, 'Three source assets added')
  assert.equal(message, undefined)
  assert.deepEqual(report.catalogEntriesForReview, {
    Banner: keys[0],
    SiteFooterGroup: keys[1],
    WorkspacePanel: keys[2]
  })
  assert.deepEqual(
    report.createdNodeIds,
    created.map(node => node.id)
  )
  assert.deepEqual(report.mutatedNodeIds, ['51:3'])
  assert.match((await run()).message, /already present/u)
  assert.equal(created.length, report.createdNodeIds.length)
})

test('an existing component outside the installer section prevents duplicate creation', async () => {
  const { parent, run, created } = fixture()
  parent.children.push({ type: 'COMPONENT_SET', name: 'Banner', findAll: () => [] })
  assert.match((await run()).message, /already present/u)
  assert.equal(created.length, 0)
})

test('missing, malformed or duplicate keys never produce catalog entries', async () => {
  for (const thirdKey of [undefined, 'invalid', keys[0]]) {
    const { run } = fixture([keys[0], keys[1], thirdKey])
    const { report } = await run()
    assert.equal(report.catalogEntriesForReview, null)
    assert.equal(report.components.length, 3)
  }
})

test('rolls back new page nodes on initial attachment, initial setup or nested attachment failure', async () => {
  for (const stage of ['attach', 'setup', 'nested']) {
    const { figma, page, parent, swipeCard, created, run } = fixture()
    const fail = () => {
      throw new Error('Injected failure')
    }
    const createFrame = figma.createFrame
    figma.createFrame = () => {
      const node = createFrame()
      if (stage === 'setup') node.setBoundVariable = fail
      if (stage === 'nested') node.appendChild = fail
      return node
    }
    if (stage === 'attach') parent.appendChild = fail
    assert.match((await run()).message, /Injected failure/u)
    assert.equal(created.length, stage === 'nested' ? 2 : 1)
    assert.ok(created.every(node => node.removed))
    assert.deepEqual(page.children, [parent])
    assert.deepEqual(parent.children, [swipeCard])
  }
})
