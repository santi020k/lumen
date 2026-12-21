import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const read = path => readFile(new URL(`../${path}`, import.meta.url), 'utf8')
const json = async path => JSON.parse(await read(path))
const catalog = (await json('packages/swift/Localization/Localizable.xcstrings')).strings

test('shared labels agree in both languages across the published catalog and native resources', async () => {
  const labels = await json('tokens/lumen.strings.json')
  assert.deepEqual(await json('packages/tokens/lumen.strings.json'), labels)

  for (const locale of ['en', 'es']) {
    const resources = await json(
      `packages/arkui/src/main/resources/${locale === 'en' ? 'base' : locale}/element/string.json`
    )
    const android = await read(`packages/compose/src/main/res/values${locale === 'en' ? '' : '-es'}/lumen_strings.xml`)
    const harmony = new Map(resources.string.map(({ name, value }) => [name, value]))
    for (const [key, translations] of Object.entries(labels)) {
      const name = `lumen_${key}`
      const value = translations[locale]
      assert.equal(catalog[translations.en].localizations[locale].stringUnit.value, value)
      assert.equal(harmony.get(name), value)
      assert.ok(android.includes(`name="${name}"`), name)
    }
  }
})

test('the optional host catalog includes state labels without promoting implementation details', () => {
  for (const label of ['Progress', 'Not selected', 'Collapse', 'Search countries', 'No symbols found']) {
    assert.equal(catalog[label].localizations.en.stringUnit.value, label)
  }
  for (const key of ['CFBundleVersion', 'Inter', 'Fonts', 'LumenPhoneMetadata', 'info.circle', '']) {
    assert.ok(!Object.hasOwn(catalog, key))
  }
})
