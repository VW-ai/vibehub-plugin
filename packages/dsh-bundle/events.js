/**
 * The VibeHub-owned durable Run event family.
 *
 * DSH's event log is the transport and replay substrate; canonical Ticket,
 * Context, Evidence, and Outcome files in `.vibehub/` stay the source of
 * truth. Every event carries a stable Ticket id and executor-run id so a
 * restart replays into the same UI Run projection. Each type must have its
 * replay contract registered with the host before the first write — the
 * foundation Spike proved DSH rejects restored history containing unknown,
 * non-ignorable custom events.
 */

/** Fields every vibehub/* Run event payload must carry. */
export const REQUIRED_FIELDS = ['ticket_id', 'run_id']

/**
 * type -> extra payload contract. `null` values are optional fields; strings
 * name the expected typeof. Kept as plain data so host, client, and tests
 * share one definition without importing DSH.
 */
export const RUN_EVENTS = {
  'vibehub/ticket-linked': { session_role: 'string' },
  'vibehub/run-queued': { executor: 'string' },
  'vibehub/run-started': { executor: 'string' },
  'vibehub/run-progress': { note: 'string' },
  'vibehub/run-tool': { tool: 'string', phase: 'string' },
  'vibehub/run-attention': { kind: 'string', prompt: 'string' },
  'vibehub/run-failed': { reason: 'string' },
  'vibehub/evidence-linked': { evidence_id: 'string', acceptance_ids: 'object' },
  'vibehub/run-completed': { result: 'string' },
}

export const RUN_EVENT_TYPES = Object.keys(RUN_EVENTS)

/** Validate one payload against its type's contract. Returns error strings. */
export function validateRunEvent(type, payload) {
  const contract = RUN_EVENTS[type]
  if (!contract) return [`unknown vibehub event type: ${type}`]
  const errors = []
  for (const field of REQUIRED_FIELDS) {
    if (typeof payload?.[field] !== 'string' || !payload[field]) {
      errors.push(`${type}: payload.${field} must be a non-empty string`)
    }
  }
  for (const [field, expected] of Object.entries(contract)) {
    if (payload?.[field] !== undefined && typeof payload[field] !== expected) {
      errors.push(`${type}: payload.${field} must be ${expected} when present`)
    }
  }
  return errors
}
