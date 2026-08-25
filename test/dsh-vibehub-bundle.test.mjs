import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'

const root = new URL('../', import.meta.url)
const read = path => readFile(new URL(path, root), 'utf8')

test('production Bundle is out-of-tree with the composition the feasibility report fixed', async () => {
  const manifest = JSON.parse(await read('packages/dsh-bundle/package.json'))
  const patch = await read('packages/dsh-bundle/cordis.patch.yml')
  assert.equal(manifest.name, 'dsh-vibehub')
  assert.equal(manifest.dsh.bundle.patch, './cordis.patch.yml')
  assert.equal(manifest.dsh.client.platform, 'web')
  assert.equal(manifest.exports['./client'], './client.js')
  assert.equal(manifest.exports['./package.json'], './package.json')
  assert.match(patch, /id: dsh-vibehub/)
  assert.doesNotMatch(patch, /foundation-spike/)
})

test('vibehub run event family matches the feasibility contract and stays canonical-file-first', async () => {
  const { RUN_EVENTS, RUN_EVENT_TYPES, REQUIRED_FIELDS, validateRunEvent } = await import(
    new URL('packages/dsh-bundle/events.js', root)
  )
  const report = await read('docs/DEEPSEEK_HARNESS_FEASIBILITY.md')
  for (const type of [
    'vibehub/ticket-linked',
    'vibehub/run-queued',
    'vibehub/run-started',
    'vibehub/run-progress',
    'vibehub/run-tool',
    'vibehub/run-attention',
    'vibehub/run-failed',
    'vibehub/evidence-linked',
    'vibehub/run-completed',
  ]) {
    assert.ok(RUN_EVENTS[type], `event family missing ${type}`)
    assert.match(report, new RegExp(`\`${type.replaceAll('/', '\\/')}\``))
  }
  assert.equal(RUN_EVENT_TYPES.length, 9)
  assert.deepEqual(REQUIRED_FIELDS, ['ticket_id', 'run_id'])
  assert.deepEqual(validateRunEvent('vibehub/run-queued', { ticket_id: 't', run_id: 'r' }), [])
  assert.ok(validateRunEvent('vibehub/run-queued', { ticket_id: 't' }).length > 0)
  assert.ok(validateRunEvent('vibehub/unknown', {}).length > 0)
})

test('client module uses only official additive seams and fabricates no product state', async () => {
  const client = await read('packages/dsh-bundle/client.js')
  assert.match(client, /id: 'dsh-vibehub'/)
  assert.match(client, /conversation\.view/)
  assert.match(client, /shell\.overlay/)
  assert.doesNotMatch(client, /register\(\{\s*name: '(root|sidebar|conversation)'/)
  assert.doesNotMatch(client, /VH-001|ticket-demo/)
})
