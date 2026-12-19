// Usage: node context.mjs <runDir> <arm> [-- <claude arguments without the prompt>]
// Writes <runDir>/context-<arm>.md: exactly what the session's agent could see. run-session.sh calls it with the
// claude arguments before the session (saved as command-<arm>.json) and without them after it, to add the
// tools, skills and MCP server status from the transcript's first system init event.
// Stops with exit code 1 when a CLAUDE.md, CLAUDE.local.md or AGENTS.md above the app folder could load into it.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import os from 'node:os'
import path from 'node:path'

const [runDir, arm, separator, ...cliArgs] = process.argv.slice(2)
if (!runDir || !arm || (separator !== undefined && separator !== '--')) {
  console.error('Usage: node context.mjs <runDir> <arm> [-- <claude arguments>]')
  process.exit(1)
}
const appDir = path.join(runDir, arm, 'orbit')
const commandFile = path.join(runDir, `command-${arm}.json`)
if (separator === '--') {
  fs.writeFileSync(commandFile, `${JSON.stringify({ recordedAt: new Date().toISOString(), claudeCodeVersion: process.env.CLAUDE_CODE_VERSION ?? null, args: cliArgs }, null, 1)}\n`)
}
const command = JSON.parse(fs.readFileSync(commandFile, 'utf8'))
const args = command.args

const sha256 = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const readJson = file => { try { return JSON.parse(fs.readFileSync(file, 'utf8')) } catch { return null } }
const walk = dir => fs.existsSync(dir)
  ? fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(path.join(dir, entry.name)) : [path.join(dir, entry.name)])
  : []
const git = (cwd, ...gitArgs) => { try { return execFileSync('git', gitArgs, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() } catch { return '' } }

// Flags and their values, as claude parses them: --allowedTools takes values until the next flag.
const flags = {}
for (let i = 0; i < args.length; i++) {
  const arg = args[i]
  if (!arg.startsWith('--')) continue
  const values = []
  while (i + 1 < args.length && !args[i + 1].startsWith('--')) values.push(args[++i])
  flags[arg.slice(2)] = values
}
const flag = name => flags[name]?.[0]

// The package.json that owns a file: walks up from the file.
const owningPackage = file => {
  for (let dir = path.dirname(file); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const manifest = readJson(path.join(dir, 'package.json'))
    if (manifest?.name) return { dir, name: manifest.name, version: manifest.version }
  }
  return null
}

const lines = []
const out = (...text) => lines.push(...text)
const fence = (text, lang = 'text') => out(`\`\`\`${lang}`, text.replace(/\s+$/u, ''), '```', '')

out(`# Session context: ${path.basename(runDir)} / ${arm}`, '')
out(`Recorded ${command.recordedAt} by context.mjs, from the claude command line run-session.sh used and the files in the app folder.`, '')
out('## Session', '')
out(`- App folder: \`${appDir}\``)
out(`- Claude Code: ${command.claudeCodeVersion ?? 'unknown'}`)
out(`- Model: \`${flag('model')}\`, effort \`${flag('effort')}\`, budget ${flag('max-budget-usd')} USD`)
out(`- Setting sources: \`${JSON.stringify(flag('setting-sources') ?? '')}\`${flags['disable-slash-commands'] ? ', slash commands disabled' : ''}`)
out(`- Built-in tools (\`--tools\`): ${(flag('tools') ?? '').split(',').map(tool => `\`${tool}\``).join(', ')}`)
out(`- Pre-approved (\`--allowedTools\`): ${(flags.allowedTools ?? []).map(tool => `\`${tool}\``).join(', ')}`)
out(`- Permission mode: \`${flag('permission-mode')}\`; no session persistence; \`--strict-mcp-config\` with \`${flag('mcp-config')}\``)
out('- Environment: `GIT_CONFIG_GLOBAL=/dev/null`, neutral Git author and committer, `MCP_TIMEOUT=60000`', '')
out('Full argument list (the prompt follows as the last argument):', '')
fence(JSON.stringify(args, null, 1), 'json')

out('## Prompt', '')
const promptFile = path.join(runDir, `prompt-${arm}.txt`)
fence(fs.existsSync(promptFile) ? fs.readFileSync(promptFile, 'utf8') : '(missing)')

// Instruction files Claude Code could load from folders above the app (the app has its own Git repository, so
// project settings and skills come from the app folder itself).
const ancestors = []
for (let dir = path.dirname(appDir); dir !== path.dirname(dir); dir = path.dirname(dir)) {
  for (const name of ['CLAUDE.md', 'CLAUDE.local.md', 'AGENTS.md', '.claude']) {
    const file = path.join(dir, name)
    if (fs.existsSync(file)) ancestors.push(file)
  }
}
const home = os.homedir()
const leaking = ancestors.filter(file => !file.startsWith(path.join(home, '.claude')) && path.basename(file) !== '.claude')
out('## Files the agent starts with', '')
const head = git(appDir, 'rev-parse', 'HEAD')
out(`Git HEAD \`${head || 'none'}\`. Tracked files outside \`.claude/\`:`, '')
const tracked = git(appDir, 'ls-files').split('\n').filter(file => file && !file.startsWith('.claude/'))
out('| File | Bytes | SHA-256 |', '| --- | ---: | --- |')
for (const file of tracked) out(`| \`${file}\` | ${fs.statSync(path.join(appDir, file)).size} | \`${sha256(path.join(appDir, file)).slice(0, 16)}\` |`)
out('')
out(`Instruction files and \`.claude\` folders above the app folder: ${ancestors.length ? ancestors.map(file => `\`${file}\``).join(', ') : 'none'}.`, '')

out('## Installed UI packages', '')
const manifest = readJson(path.join(appDir, 'package.json')) ?? {}
const specs = { ...manifest.dependencies, ...manifest.devDependencies }
const lumen = Object.keys(specs).filter(name => name.startsWith('@santi020k/'))
if (lumen.length === 0) out('None: no UI library is installed.', '')
else {
  out('| Package | Spec in package.json | Installed version | Source SHA-256 |', '| --- | --- | --- | --- |')
  const rows = []
  const resolveFrom = name => {
    const pkg = path.join(appDir, 'node_modules', name, 'package.json')
    return fs.existsSync(pkg) ? fs.realpathSync(pkg) : null
  }
  for (const name of lumen) rows.push([name, specs[name], resolveFrom(name)])
  // lumen-core is resolved from lumen-react's own location, the copy it imports.
  const react = resolveFrom('@santi020k/lumen-react')
  if (react) {
    try { rows.push(['@santi020k/lumen-core', '(dependency of lumen-react)', createRequire(react).resolve('@santi020k/lumen-core/package.json')]) } catch {}
  }
  const workspace = path.join(appDir, 'pnpm-workspace.yaml')
  const overrides = fs.existsSync(workspace) ? fs.readFileSync(workspace, 'utf8') : ''
  for (const [name, spec, pkg] of rows) {
    const version = pkg ? readJson(pkg)?.version : 'not installed'
    const override = new RegExp(`"${name}": file:(\\S+)`, 'u').exec(overrides)?.[1]
    const tarball = /^file:(.+)$/u.exec(spec)?.[1] ?? override
    const source = tarball && fs.existsSync(tarball) ? `\`${path.basename(tarball)}\` \`${sha256(tarball).slice(0, 16)}\`` : 'npm registry'
    out(`| \`${name}\` | \`${override ? `override file:${path.basename(override)}` : spec}\` | ${version} | ${source} |`)
  }
  out('')
}

out('## Skills (`.claude/skills`)', '')
const skillsDir = path.join(appDir, '.claude', 'skills')
const skillFiles = walk(skillsDir).sort()
if (skillFiles.length === 0) out('None.', '')
else {
  out('| File | Bytes | SHA-256 |', '| --- | ---: | --- |')
  for (const file of skillFiles) out(`| \`${path.relative(skillsDir, file)}\` | ${fs.statSync(file).size} | \`${sha256(file)}\` |`)
  out('')
}

out('## MCP servers (`--mcp-config`)', '')
const mcpConfig = readJson(flag('mcp-config')) ?? { mcpServers: {} }
fence(JSON.stringify(mcpConfig, null, 1), 'json')
for (const [name, server] of Object.entries(mcpConfig.mcpServers ?? {})) {
  const entry = server.args?.find(arg => arg.endsWith('.mjs') || arg.endsWith('.js'))
  const pkg = entry ? owningPackage(entry) : null
  if (!pkg) { out(`- \`${name}\`: ${server.command} ${(server.args ?? []).join(' ')}`); continue }
  out(`- \`${name}\`: package \`${pkg.name}\` ${pkg.version}, entry \`${entry}\``)
  const commit = git(pkg.dir, 'rev-parse', 'HEAD')
  if (commit) {
    const dirty = git(pkg.dir, 'status', '--porcelain', '--', '.').split('\n').filter(Boolean).length
    out(`  - Built from a checkout at \`${commit}\`; uncommitted files in the package: ${dirty}`)
  }
  for (const file of ['dist/index.js', ...walk(path.join(pkg.dir, 'data')).map(file => path.relative(pkg.dir, file))]) {
    const full = path.join(pkg.dir, file)
    if (fs.existsSync(full)) out(`  - \`${file}\`: ${fs.statSync(full).size} bytes, SHA-256 \`${sha256(full).slice(0, 16)}\``)
  }
}
out('')

out('## Session start (first system init event)', '')
const transcript = path.join(runDir, `agent-${arm}.jsonl`)
const init = fs.existsSync(transcript)
  ? fs.readFileSync(transcript, 'utf8').split('\n').flatMap(line => { try { return [JSON.parse(line)] } catch { return [] } }).find(event => event.type === 'system' && event.subtype === 'init')
  : null
if (!init) out('Not recorded yet: the session has not run.', '')
else {
  out(`- Claude Code \`${init.claude_code_version ?? 'unknown'}\`, model \`${init.model}\`, permission mode \`${init.permissionMode}\``)
  out(`- Working folder: \`${init.cwd}\``)
  out(`- MCP servers: ${(init.mcp_servers ?? []).map(server => `\`${server.name}: ${server.status}\``).join(', ') || 'none'}`)
  out(`- Tools (${init.tools?.length ?? 0}): ${(init.tools ?? []).map(tool => `\`${tool}\``).join(', ')}`)
  for (const key of ['skills', 'slash_commands', 'agents', 'plugins']) {
    const list = init[key]
    if (Array.isArray(list)) out(`- ${key.replace('_', ' ')} (${list.length}): ${list.map(item => `\`${typeof item === 'string' ? item : (item.name ?? JSON.stringify(item))}\``).join(', ') || 'none'}`)
  }
  out('')
}

fs.writeFileSync(path.join(runDir, `context-${arm}.md`), `${lines.join('\n')}\n`)
if (leaking.length > 0) {
  console.error(`Instruction files above ${appDir} could load into the session: ${leaking.join(', ')}. Move BENCH_ROOT outside any project.`)
  process.exit(1)
}
