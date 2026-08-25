/**
 * VibeHub browser plane for the official DeepSeek Harness Web client.
 *
 * Uses only official additive client seams proven by the foundation Spike:
 * conversation.view pages, composer and assistant-action slots, and the
 * shell overlay. Native Chat, sidebar, and root stay owned by DSH. This
 * module renders only real canonical state — it never fabricates Tickets,
 * Runs, or Evidence.
 */

window.__ModuleLoader__.load({
  id: 'dsh-vibehub',
  factory: (require) => {
    const module = { exports: {} }
    const exports = module.exports
    Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' })

    const { jsx, jsxs } = require('react/jsx-runtime')
    const { useEffect, useState } = require('react')

    const css = `
      .vh-view{box-sizing:border-box;width:min(920px,100%);margin:0 auto;padding:22px 24px 140px;color:var(--dsw-alias-label-primary)}
      .vh-kicker{margin:0 0 6px;color:var(--dsw-alias-state-business-primary);font-size:11px;font-weight:650;letter-spacing:.08em;text-transform:uppercase}
      .vh-view h2{margin:0 0 5px;font-size:22px}
      .vh-muted{margin:0 0 20px;color:var(--dsw-alias-label-tertiary);font-size:13px}
      .vh-empty{padding:18px;border:1px dashed color-mix(in srgb,var(--dsw-alias-label-tertiary) 32%,transparent);border-radius:12px;color:var(--dsw-alias-label-tertiary);font-size:13px}
      .vh-overlay{pointer-events:auto;position:fixed;right:18px;bottom:18px;z-index:20;width:286px;padding:12px 14px;border:1px solid color-mix(in srgb,var(--dsw-alias-label-tertiary) 28%,transparent);border-radius:12px;background:color-mix(in srgb,var(--dsw-alias-bg-module-platform) 94%,transparent);box-shadow:0 10px 34px rgba(0,0,0,.18);color:var(--dsw-alias-label-primary);backdrop-filter:blur(18px)}
      .vh-overlay[hidden]{display:none}
      .vh-overlay-head{display:flex;justify-content:space-between;gap:12px;font-size:12px;font-weight:650}
      .vh-overlay p{margin:7px 0 0;color:var(--dsw-alias-label-tertiary);font-size:12px}
      .vh-running{color:#ef9f27}
      @media(max-width:640px){.vh-view{padding:16px 14px 120px}.vh-overlay{left:12px;right:12px;bottom:12px;width:auto}}
    `
    const styleId = 'dsh-vibehub/client.css'
    if (!document.querySelector(`style[data-plugin-css="${styleId}"]`)) {
      const style = document.createElement('style')
      style.dataset.plugin = 'dsh-vibehub'
      style.dataset.pluginCss = styleId
      style.textContent = css
      document.head.appendChild(style)
    }

    function TasksView({ sessionId }) {
      return jsxs('section', { className: 'vh-view', 'data-vibehub-view': 'tasks', children: [
        jsx('p', { className: 'vh-kicker', children: 'VibeHub · Tasks' }),
        jsx('h2', { children: 'The canonical Ticket graph' }),
        jsx('p', { className: 'vh-muted', children: `Session ${String(sessionId).slice(0, 8)} · read from checked-in .vibehub documents` }),
        jsx('div', { className: 'vh-empty', children: 'No canonical Ticket graph is connected to this Session yet. Open a workspace with a .vibehub project to see its Tasks here.' }),
      ] })
    }

    function ExecutionOverlay() {
      const [run, setRun] = useState(null)
      useEffect(() => {
        const listener = event => setRun(event.detail)
        document.addEventListener('vibehub:run-state', listener)
        return () => document.removeEventListener('vibehub:run-state', listener)
      }, [])
      if (run === null) return null
      return jsxs('aside', { className: 'vh-overlay', 'data-vibehub-overlay': true, children: [
        jsxs('div', { className: 'vh-overlay-head', children: [
          jsx('span', { children: `${run.ticket_id} · Execution` }),
          jsx('span', { className: 'vh-running', children: run.phase }),
        ] }),
        jsx('p', { children: run.note ?? '' }),
      ] })
    }

    const inject = ['slots', 'sessions']
    function apply(ctx) {
      ctx.slots.inject('conversation.view', () => ctx.slots.register({
        name: 'conversation.view', id: 'vibehub-tasks', order: 30, label: () => 'Tasks',
      }, TasksView))
      ctx.slots.inject('shell.overlay', () => ctx.slots.register({
        name: 'shell.overlay', id: 'vibehub-execution', order: 30,
      }, ExecutionOverlay))
    }

    exports.inject = inject
    exports.apply = apply
    return module.exports
  },
})
