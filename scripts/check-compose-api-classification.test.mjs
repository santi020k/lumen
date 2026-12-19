// cspell:words WTKRHQ Landroidx Ljava Lcom
// The fixture preserves JVM descriptors and Kotlin's composable name suffix.
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { resolve } from 'node:path'
import test from 'node:test'

const repositoryRoot = resolve(import.meta.dirname, '..')
const checkerPath = resolve(repositoryRoot, 'scripts', 'check-compose-api-classification.mjs')

const sourceClassificationPath = resolve(repositoryRoot, 'registry', 'compose-api-classification.json')

const sourcePhonePath = resolve(
  repositoryRoot,
  'packages',
  'compose',
  'phone',
  'src',
  'main',
  'kotlin',
  'com',
  'santi020k',
  'lumen',
  'PhoneComponents.kt'
)

const runClassification = async (mutate, mutateSource) => {
  const temporaryDirectory = await mkdtemp(resolve(tmpdir(), 'lumen-compose-classification-'))

  try {
    const classification = JSON.parse(await readFile(sourceClassificationPath, 'utf8'))
    const source = await readFile(sourcePhonePath, 'utf8')

    mutate(classification)

    const classificationPath = resolve(temporaryDirectory, 'classification.json')
    const phoneSourcePath = resolve(temporaryDirectory, 'PhoneComponents.kt')

    await Promise.all([
      writeFile(classificationPath, `${JSON.stringify(classification, null, 2)}\n`),
      writeFile(phoneSourcePath, mutateSource ? mutateSource(source) : source)
    ])

    return spawnSync(
      process.execPath,
      [checkerPath, '--classification', classificationPath, '--phone-source', phoneSourcePath],
      { cwd: repositoryRoot, encoding: 'utf8', timeout: 2_000 }
    )
  } finally {
    await rm(temporaryDirectory, { force: true, recursive: true })
  }
}

test('accepts the reviewed Compose API maturity classification', async () => {
  const result = await runClassification(() => undefined)

  assert.equal(result.status, 0, result.stderr)

  const classification = JSON.parse(await readFile(sourceClassificationPath, 'utf8'))

  assert.equal(
    result.stdout,
    `Validated ${classification.supported.length} Supported, ` +
      `${classification.experimental.length} Experimental, and ` +
      `${classification.deprecated.length} deprecated Compose API declarations.\n`
  )
})

test('rejects an unclassified Compose declaration', async () => {
  const result = await runClassification(classification => {
    classification.supported = classification.supported.filter(identifier => identifier !== 'LumenButton')
  })

  assert.equal(result.status, 1)

  assert.match(result.stderr, /public ABI and maturity classifications differ/)
})

test('rejects the obsolete experimental phone opt-in after graduation', async () => {
  const result = await runClassification(
    () => undefined,
    source => `${source}\nannotation class ExperimentalLumenPhoneApi\n`
  )

  assert.equal(result.status, 1)

  assert.match(result.stderr, /obsolete experimental phone opt-in/)
})

test('rejects duplicate maturity classifications', async () => {
  const result = await runClassification(classification => {
    classification.deprecated = ['LumenButton']
  })

  assert.equal(result.status, 1)

  assert.match(result.stderr, /appears in more than one classification/)
})

const facadeApi = `public final class com/santi020k/lumen/ControlContentKt {
    public static final fun LumenControlContent-4WTKRHQ (JLkotlin/jvm/functions/Function2;Landroidx/compose/runtime/Composer;I)V
}

public final class com/santi020k/lumen/TimerComponentsKt {
    public static final fun LumenTimer (Ljava/lang/String;Landroidx/compose/runtime/Composer;II)V
}

public final class com/santi020k/lumen/TimerModelsKt {
}

public final class com/santi020k/lumen/LumenTimerConfiguration {
    public final fun snapshot (J)Lcom/santi020k/lumen/LumenTimerSnapshot;
}

public final class com/santi020k/lumen/LumenTimerSnapshot {
}
`

const runFacadeClassification = async supported => {
  const temporaryDirectory = await mkdtemp(resolve(tmpdir(), 'lumen-compose-facade-'))
  const scriptsDirectory = resolve(temporaryDirectory, 'scripts')
  const composeDirectory = resolve(temporaryDirectory, 'packages', 'compose')
  const apiDirectory = resolve(composeDirectory, 'api')
  const artifacts = ['icons', 'phone', 'qr', 'fonts']
  const fixtureCheckerPath = resolve(scriptsDirectory, 'check-compose-api-classification.mjs')
  const classificationPath = resolve(temporaryDirectory, 'classification.json')
  const phoneSourcePath = resolve(temporaryDirectory, 'PhoneComponents.kt')

  try {
    await Promise.all([
      mkdir(scriptsDirectory),
      mkdir(apiDirectory, { recursive: true }),
      ...artifacts.map(artifact => mkdir(resolve(composeDirectory, artifact, 'api'), { recursive: true }))
    ])
    await Promise.all([
      readFile(checkerPath, 'utf8').then(source => writeFile(fixtureCheckerPath, source)),
      writeFile(resolve(apiDirectory, 'lumen-compose.api'), facadeApi),
      ...artifacts.map(artifact => writeFile(resolve(composeDirectory, artifact, 'api', `${artifact}.api`), '')),
      writeFile(
        classificationPath,
        JSON.stringify({
          schemaVersion: 1,
          supported: [...supported].sort((left, right) => left.localeCompare(right)),
          experimental: [],
          deprecated: []
        })
      ),
      writeFile(phoneSourcePath, 'package com.santi020k.lumen\n')
    ])

    return spawnSync(
      process.execPath,
      [fixtureCheckerPath, '--classification', classificationPath, '--phone-source', phoneSourcePath],
      { cwd: temporaryDirectory, encoding: 'utf8', timeout: 2_000 }
    )
  } finally {
    await rm(temporaryDirectory, { force: true, recursive: true })
  }
}

test('classifies authored control and timer declarations instead of Kotlin file facades', async () => {
  const result = await runFacadeClassification([
    'LumenControlContent',
    'LumenTimer',
    'LumenTimerConfiguration',
    'LumenTimerSnapshot'
  ])

  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /Validated 4 Supported, 0 Experimental/)
})

test('rejects a Kotlin facade in place of its public control function', async () => {
  const result = await runFacadeClassification([
    'ControlContentKt',
    'LumenTimer',
    'LumenTimerConfiguration',
    'LumenTimerSnapshot'
  ])

  assert.equal(result.status, 1)
  assert.match(result.stderr, /public ABI and maturity classifications differ/)
})
