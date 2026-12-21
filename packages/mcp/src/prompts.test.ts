import { Client, InMemoryTransport } from '@modelcontextprotocol/client'
import { describe, expect, test as it } from 'vitest'

import { buildPromptText, maxPromptArgumentLength, migratePromptText, reviewPromptText } from './prompts.js'
import { createLumenServer } from './server.js'

const withClient = async (callback: (client: Client) => Promise<void>) => {
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: 'lumen-mcp-prompt-tests', version: '1.0.0' })
  const server = createLumenServer()

  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)])

  try {
    await callback(client)
  } finally {
    await client.close()

    if (server.isConnected()) await server.close()
  }
}

const promptText = (result: Awaited<ReturnType<Client['getPrompt']>>): string =>
  result.messages.map(message => (message.content.type === 'text' ? message.content.text : '')).join('\n')

describe('Lumen workflow prompts', () => {
  it('lists the build, review, and migrate prompts with their arguments', async () => {
    await withClient(async client => {
      const { prompts } = await client.listPrompts()
      const byName = new Map(prompts.map(prompt => [prompt.name, prompt]))

      expect([...byName.keys()].sort()).toEqual(['lumen-build', 'lumen-migrate', 'lumen-review'])
      expect(byName.get('lumen-build')?.arguments).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ name: 'request', required: true }),
          expect.objectContaining({ name: 'target' })
        ])
      )

      const target = byName.get('lumen-build')?.arguments?.find(argument => argument.name === 'target')

      expect(target?.description).toContain('Omit to detect it from the project.')
      expect(target?.required).toBe(false)
      expect(byName.get('lumen-review')?.arguments).toEqual(
        expect.arrayContaining([expect.objectContaining({ name: 'scope', required: true })])
      )
      expect(
        byName.get('lumen-migrate')?.arguments?.find(argument => argument.name === 'targetVersion')?.required
      ).not.toBe(true)
    })
  })

  it('returns a build workflow that quotes the request and names the catalog tools', async () => {
    await withClient(async client => {
      const result = await client.getPrompt({
        arguments: { request: 'An accessible settings screen', target: 'react' },
        name: 'lumen-build'
      })
      const text = promptText(result)

      expect(result.messages).toHaveLength(1)
      expect(result.messages[0]?.role).toBe('user')
      expect(text).toContain('<<<\nAn accessible settings screen\n>>>')
      expect(text).toContain('Target: react.')

      for (const tool of [
        'lumen_check_compatibility',
        'lumen_get_setup',
        'lumen_search',
        'lumen_get_component',
        'lumen_get_tokens',
        'lumen_search_icons',
        'lumen_validate'
      ]) {
        expect(text).toContain(tool)
      }
    })
  })

  it.each(['astro', 'react', 'elements'] as const)('guides layout choices and review for %s', target => {
    const build = buildPromptText({ request: 'A festival program', target })
    const review = reviewPromptText({ scope: 'The festival program', target })

    expect(build).toContain('audience, primary task')
    expect(build).toContain('compare two layouts with different focal points and content grouping')
    expect(build).toContain('before choosing a theme or palette')
    expect(build).toContain('Swiss, Editorial, Cinematic, Industrial, Boutique, Playful and Utility')
    expect(build).toContain('optional art directions')
    expect(build).toContain('Never use these labels as preset names')
    expect(build).toContain('start a short Markdown brief if none exists')
    expect(build).toContain('Skip discovery for known names')
    expect(build).toContain('one lumen_get_components call with includeSetup: true')
    expect(review).toContain('align numeric headings with their values')
    expect(review).toContain('phone and desktop widths')
    expect(review).toContain('primary content or action')
    expect(review).toContain('how each issue affects the task')
    expect(review).not.toContain('compare two layouts')
    expect(review).not.toContain('start a short Markdown brief')

    for (const text of [build, review]) {
      expect(text).toContain('docs/design-brief.md')
      expect(text).toContain('representative screens, project tokens and supplied references')
      expect(text).toContain('mobile reading order')
      expect(text).toContain('existing design system')
      expect(text).toContain('realistic titles and item counts')
      expect(text).toContain('help comparison or hide priority')
      expect(text).toContain('delay the main task')
      expect(text).not.toContain('Check supportedPlatforms on native contracts')
    }
  })

  it('keeps web layout guidance out of detection, migration and non-web workflows', () => {
    const prompts = [migratePromptText({ target: 'astro', targetVersion: '7.0.0' })]

    for (const target of [undefined, 'swiftui', 'dioxus', 'gpui'] as const) {
      prompts.push(buildPromptText({ request: 'A program', target }), reviewPromptText({ scope: 'A program', target }))
    }

    for (const text of prompts) {
      expect(text).not.toContain('docs/design-brief.md')
      expect(text).not.toContain('optional art directions')
      expect(text).not.toContain('mobile reading order')
      expect(text).not.toContain('compare two layouts')
      expect(text).not.toContain('three-column grid')
    }
  })

  it('distinguishes the desktop controls from GPUI Community Edition and theme setup', () => {
    const gpui = buildPromptText({ request: 'A toolbar', target: 'gpui' })

    expect(gpui).toContain('lumen-gpui with gpui-kit 1.0')
    expect(gpui).toContain('lumen-gpui-ce')
    expect(gpui).toContain('lumen_gpui_ce::{Badge, Button, Spinner}')
    expect(gpui).toContain('Pass components such as Button or Tree')
    expect(gpui).toContain('.detach_and_log_err(cx)')
    expect(gpui).not.toContain('the target adapter’s public primitive')
    expect(buildPromptText({ request: 'A toolbar', target: 'react' })).toContain(
      'the target adapter’s public primitive'
    )
  })

  it('asks icon searches for one target snippet and tokens without theme detail', () => {
    const react = buildPromptText({ request: 'A toolbar', target: 'react' })
    const detected = buildPromptText({ request: 'A toolbar' })

    expect(react).toContain('lumen_search_icons with framework "react"')
    expect(react).toContain('Reuse its icon snippets and search only for missing icons')
    expect(react).toContain('pass theme only when applying one')
    expect(reviewPromptText({ scope: 'src/App.tsx', target: 'react' })).toContain(
      'lumen_search_icons with framework "react"'
    )
    expect(buildPromptText({ request: 'A toolbar', target: 'gpui' })).not.toContain('lumen_search_icons with framework')
    expect(detected).not.toContain('lumen_search_icons with framework')
  })

  it('routes native targets to native contracts and off the web validator', () => {
    const text = buildPromptText({ request: 'A settings list', target: 'swiftui' })

    expect(text).toContain('one lumen_get_native_components call')
    expect(text).not.toContain('lumen_get_component at detail')
    expect(text).toContain('lumen_validate checks Astro, React, and Elements only')
    expect(reviewPromptText({ scope: 'Settings.swift', target: 'compose' })).toContain(
      'lumen_validate checks web files only'
    )
  })

  it('routes Dioxus to its component contracts, never the native tool', () => {
    const build = buildPromptText({ request: 'A settings card', target: 'dioxus' })
    const review = reviewPromptText({ scope: 'src/settings.rs', target: 'dioxus' })

    expect(build).toContain('lumen_get_component, framework "dioxus"')
    expect(review).toContain('lumen_get_component and framework "dioxus"')

    for (const text of [build, review]) {
      expect(text).not.toContain('lumen_get_native_component')
    }
  })

  it('asks for project detection when no target is given', () => {
    const prompts = [
      buildPromptText({ request: 'A dashboard' }),
      reviewPromptText({ scope: 'src/pages' }),
      migratePromptText({ targetVersion: '7.0.0' })
    ]

    for (const prompt of prompts) {
      expect(prompt).toContain('detect the framework or native platform')
      expect(prompt).toContain('prompt again with the explicit target')
      expect(prompt).not.toContain('lumen_get_component at detail')
      expect(prompt).not.toContain('Run lumen_validate')
      expect(prompt).not.toContain('lumen doctor --json')
      expect(prompt).not.toContain('lumen audit-consumer')
    }
  })

  it('previews the icon codemod only when upgrading React Native to Lumen 7', () => {
    const command = 'lumen codemod react-native-icons --dry-run'
    const prompt = migratePromptText({ target: 'react-native', targetVersion: '7.0.0' })

    expect(prompt).toContain(command)
    expect(prompt).toContain('@santi020k/lumen-react-native/icons')
    expect(migratePromptText({ target: 'react-native', targetVersion: '6.0.0' })).not.toContain(command)
    expect(migratePromptText({ target: 'react', targetVersion: '7.0.0' })).not.toContain(command)
  })

  it('defaults migration to Lumen 7 and runs earlier migrations with the CLI that still ships them', async () => {
    await withClient(async client => {
      const latest = promptText(await client.getPrompt({ arguments: { target: 'react' }, name: 'lumen-migrate' }))

      expect(latest).toContain('Lumen upgrade to 7.0.0')
      expect(latest).toContain('lumen_get_migration with targetVersion "7.0.0"')
      expect(latest).toContain('lumen doctor --json')
      expect(latest).toContain('lumen audit-consumer . --version 7.0.0 --json')
      expect(latest).toContain('@santi020k/lumen-core subpaths')
      expect(latest).toContain('moved Elements constructors and React Native exports')
      expect(latest).toContain('retired-migration-export')
      expect(latest).toContain('targetVersion "6.0.0"')
      expect(latest).not.toMatch(/migrate v\d/u)
    })

    const previous = migratePromptText({ target: 'react', targetVersion: '6.0.0' })

    expect(previous).toContain('npx @santi020k/lumen@5 migrate v2')
    expect(previous).toContain('npx @santi020k/lumen@6 migrate v5')
    expect(previous).toContain('lumen audit-consumer . --version 6.0.0 --json')
    expect(previous).not.toContain('npx @santi020k/lumen@5 migrate v5')
  })

  it('completes target and version arguments from their allowed values', async () => {
    await withClient(async client => {
      const targets = await client.complete({
        argument: { name: 'target', value: 'r' },
        ref: { name: 'lumen-build', type: 'ref/prompt' }
      })
      const versions = await client.complete({
        argument: { name: 'targetVersion', value: '6' },
        ref: { name: 'lumen-migrate', type: 'ref/prompt' }
      })

      expect(targets.completion.values).toEqual(['react', 'react-native'])
      expect(versions.completion.values).toEqual(['6.0.0'])
    })
  })

  it('rejects unsupported targets, blank requests, and oversized arguments', async () => {
    await withClient(async client => {
      await expect(
        client.getPrompt({ arguments: { request: 'A form', target: 'vue' }, name: 'lumen-build' })
      ).rejects.toThrow()
      await expect(client.getPrompt({ arguments: { request: '   ' }, name: 'lumen-build' })).rejects.toThrow()
      await expect(
        client.getPrompt({
          arguments: { scope: 'x'.repeat(maxPromptArgumentLength + 1) },
          name: 'lumen-review'
        })
      ).rejects.toThrow()
      await expect(client.getPrompt({ arguments: { targetVersion: '5.0.0' }, name: 'lumen-migrate' })).rejects.toThrow()
    })
  })
})
