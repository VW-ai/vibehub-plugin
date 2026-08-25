/**
 * VibeHub host plane inside DeepSeek Harness.
 *
 * DSH owns Sessions, models, tools, and execution; VibeHub owns the canonical
 * Git-native Ticket, Context, Evidence, and Outcome documents. Every host
 * behavior here goes through the repository's own `vh.mjs` contract so the
 * checked-in files stay the single source of truth — the DSH event log is
 * only a projection over them.
 */

import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { promisify } from 'node:util'

import { validateRunEvent } from './events.js'

const execFileAsync = promisify(execFile)

export const name = 'dsh-vibehub'
export const inject = ['commands']

/** Walk up from a session cwd to the repository that carries `.vibehub/`. */
export function findVibehubRoot(startPath) {
  let current = startPath
  while (current) {
    if (existsSync(join(current, '.vibehub'))) return current
    const parent = dirname(current)
    if (parent === current) return null
    current = parent
  }
  return null
}

/** Locate the canonical vh.mjs contract inside a VibeHub repository. */
export function findVhScript(root) {
  for (const candidate of [
    join(root, 'skills/vibehub-core/scripts/vh.mjs'),
    join(root, '.claude/skills/vibehub-core/scripts/vh.mjs'),
  ]) {
    if (existsSync(candidate)) return candidate
  }
  return null
}

async function vh(root, args) {
  const script = findVhScript(root)
  if (!script) throw new Error(`no vibehub-core vh.mjs found under ${root}`)
  const { stdout } = await execFileAsync(process.execPath, [script, ...args, '--repo', root], {
    timeout: 30_000,
    maxBuffer: 8 * 1024 * 1024,
  })
  const envelope = JSON.parse(stdout)
  if (!envelope.ok) throw new Error(envelope.error?.message ?? 'vh.mjs failed')
  return envelope.data
}

/**
 * Append one durable VibeHub Run event after validating it against the
 * shared event family contract in `./events.js`.
 *
 * The event carries the envelope `ignorable` marker: at the pinned upstream,
 * out-of-repo plugin event types are outside `KNOWN_SESSION_EVENT_TYPES` by
 * construction and DSH defers a plugin registration surface, so `ignorable`
 * is the sanctioned way to keep restored history readable. Losing these
 * events can never lose product truth because the canonical `.vibehub`
 * files remain the source of record.
 */
export function appendRunEvent(agent, type, payload) {
  const errors = validateRunEvent(type, payload)
  if (errors.length > 0) throw new Error(`refusing to append ${type}: ${errors.join('; ')}`)
  return agent.session.append(type, payload, { ignorable: true })
}

export function apply(ctx) {
  ctx.commands.register({
    name: 'vibehub-status',
    description: 'Show the canonical VibeHub Ticket frontier for this workspace without a model turn.',
    handler: async ({ agent }) => {
      const cwd = agent.session.cwd ?? process.cwd()
      const root = findVibehubRoot(cwd)
      if (!root) {
        return { kind: 'success', text: `No .vibehub project found from ${cwd}. Open a workspace with a VibeHub repository.` }
      }
      try {
        const frontier = await vh(root, ['ticket', 'frontier'])
        const lines = []
        for (const [group, label] of [
          ['ready_to_execute', 'ready to execute'],
          ['needs_refinement', 'needs refinement'],
          ['needs_human', 'needs human'],
          ['ready_to_closeout', 'ready to close out'],
          ['needs_replan', 'needs replan'],
          ['waiting', 'waiting'],
        ]) {
          const ids = (frontier[group] ?? []).map(item => item?.ticket?.ticket_id ?? String(item))
          if (ids.length > 0) lines.push(`${label} (${ids.length}): ${ids.slice(0, 5).join(', ')}${ids.length > 5 ? ', …' : ''}`)
        }
        return {
          kind: 'success',
          text: lines.length > 0 ? `VibeHub frontier for ${root}\n${lines.join('\n')}` : `VibeHub frontier for ${root}: no actionable Tickets.`,
        }
      } catch (error) {
        return { kind: 'error', text: `vh.mjs frontier failed: ${error.message}` }
      }
    },
  })
}
