#!/usr/bin/env node
/**
 * Boot smoke for the production dsh-vibehub Bundle — feasibility smoke tests
 * 1-4: pinned upstream contract, official out-of-tree install into an
 * isolated Web Profile, --dump-config layer order, and real Web boot with
 * graceful shutdown on loopback.
 *
 * Needs network and the pinned DeepSeek Harness CLI, so it is not part of
 * `npm test`. Run explicitly:
 *
 *   node scripts/dsh-slice-smoke.mjs [--keep-home]
 *
 * Environment:
 *   VIBEHUB_DSH_CLI   command that runs the pinned CLI (default: a local
 *                     install at /tmp/dsh-runtime/node_modules/.bin/dsh,
 *                     falling back to `npx @deepseek-ai/dsh@<lock version>`)
 *   VIBEHUB_DSH_HOME  isolated profile home (default: a fresh temp dir)
 *   VIBEHUB_DSH_PORT  loopback port for the boot check (default: 31843)
 */

import { spawn, execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, readFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const lock = JSON.parse(readFileSync(join(root, 'spikes/deepseek-harness/upstream-lock.json'), 'utf8'))
const bundlePath = join(root, 'packages/dsh-bundle')
const port = Number(process.env.VIBEHUB_DSH_PORT ?? 31843)
const keepHome = process.argv.includes('--keep-home')
const home = process.env.VIBEHUB_DSH_HOME ?? mkdtempSync(join(tmpdir(), 'vibehub-dsh-smoke-'))

const localCli = '/tmp/dsh-runtime/node_modules/.bin/dsh'
const cli = process.env.VIBEHUB_DSH_CLI
  ?? (existsSync(localCli) ? localCli : `npx -y ${lock.package}`)
const [cliCmd, ...cliBase] = cli.split(' ')

const results = []
const record = (check, ok, detail) => {
  results.push({ check, ok, detail })
  process.stderr.write(`${ok ? 'ok' : 'FAIL'} ${check}: ${detail}\n`)
}

const run = (args, options = {}) =>
  execFileSync(cliCmd, [...cliBase, ...args], {
    env: { ...process.env, DSH_HOME: home },
    encoding: 'utf8',
    timeout: options.timeout ?? 240_000,
    stdio: ['ignore', 'pipe', 'pipe'],
  })

try {
  // 1. Pinned upstream contract: the CLI we boot must match the checked-in lock.
  const version = run(['--version']).trim()
  record('pinned-cli-version', version.includes(lock.version), `cli reports ${version}, lock pins ${lock.version}`)

  // 2. Official out-of-tree Bundle install into the isolated Web profile.
  const install = run(['plugin', '--profile', 'web', 'add', bundlePath], { timeout: 600_000 })
  record('bundle-installs', true, install.trim().split('\n').at(-1) ?? 'installed')

  // 3. Layer order: dsh-base, dsh-web-app, then the dsh-vibehub row.
  const config = run(['--profile', 'web', '--dump-config'])
  const base = config.indexOf('dsh-base')
  const web = config.indexOf('dsh-web-app')
  const vibehub = config.indexOf('dsh-vibehub')
  record(
    'layer-order',
    base !== -1 && web !== -1 && vibehub !== -1 && base < vibehub && web < vibehub,
    `offsets base=${base} web-app=${web} vibehub=${vibehub}`,
  )

  // 4. Real Web boot on loopback, client manifest advertises the module, SIGINT shuts down.
  const boot = spawn(cliCmd, [...cliBase, '--profile', 'web', '--port', String(port)], {
    env: { ...process.env, DSH_HOME: home },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let bootLog = ''
  boot.stdout.on('data', chunk => { bootLog += chunk })
  boot.stderr.on('data', chunk => { bootLog += chunk })

  const until = Date.now() + 240_000
  let status = 0
  while (Date.now() < until) {
    try {
      status = (await fetch(`http://127.0.0.1:${port}/`)).status
      if (status === 200) break
    } catch { /* not up yet */ }
    await new Promise(resolve => setTimeout(resolve, 1500))
  }
  record('web-boot-http-200', status === 200, `GET / -> ${status} on 127.0.0.1:${port}`)

  let manifestHasModule = false
  try {
    const manifest = await (await fetch(`http://127.0.0.1:${port}/api/client/manifest`)).text()
    manifestHasModule = manifest.includes('dsh-vibehub')
  } catch { /* recorded below */ }
  record('client-manifest-advertises-module', manifestHasModule, 'official client manifest names dsh-vibehub')

  const exit = await new Promise(resolve => {
    boot.on('exit', code => resolve(code))
    boot.kill('SIGINT')
    setTimeout(() => { boot.kill('SIGKILL'); resolve('SIGKILL') }, 20_000)
  })
  record('graceful-shutdown', exit !== 'SIGKILL', `exit after SIGINT: ${exit}`)
  if (!results.every(result => result.ok)) process.stderr.write(`boot log tail:\n${bootLog.slice(-2000)}\n`)
} finally {
  if (!keepHome && !process.env.VIBEHUB_DSH_HOME) rmSync(home, { recursive: true, force: true })
}

console.log(JSON.stringify({ lock: lock.package, home: keepHome ? home : null, results }, null, 2))
process.exit(results.every(result => result.ok) ? 0 : 1)
