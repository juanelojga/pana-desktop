import { installReferences, syncReferences } from './media'
import { installDesks, syncDesks } from './workspace'
import { installDelivery, reconcileDelivery } from './delivery'
// The server issues a stable, opaque namespace for this installation.
// Only preferences and opaque IDs belong here, never display names or files.
export function session(sdk, paint) {
  let generation = 0
  // Refreshes can overlap an action. A reset ends it even if the same account reconnects.
  let sessionId = 0
  let signedOut = false
  const narrow = matchMedia('(max-width:1099px)')
  const wide = matchMedia('(min-width:1240px)')
  const phone = matchMedia('(max-width:480px)')
  const state = {
    side: null,
    wide: wide.matches,
    phone: phone.matches,
    compact: narrow.matches,
    sdk,
    data: null,
    device: {},
    error: null,
    busy: false,
    view: 'library',
    modal: null,
    editing: false,
    pending: null,
    query: '',
    paint,
  }

  function dismissToast() {
    if (!state.toast) return
    state.toast.el.inert = true
    state.toast.el.setAttribute('aria-hidden', 'true')
    state.toast.dismiss()
    state.toast = null
  }

  function reset() {
    generation++
    sessionId++
    state.clearAccess()
    state.pages?.clear()
    state.draftId = state.comparison = state.reviewed = null
    state.notice = state.deskId = state.expanded = null
    state.selection = []
    state.arranging = false
    PanaContextMenu.close()
    dismissToast()
    clearTimeout(state.due)
    state.banner = null
    state.data = null
    state.device = {}
    state.busy = false
    state.pending = state.modal = state.error = state.side = state.sideSource = state.opener = null
    state.query = ''
    state.editing = false
    state.view = 'library'
    paint()
  }

  function displayError(message, retry) {
    state.error = { message, retry }
    paint()
  }

  function readDevice() {
    try {
      const current = JSON.parse(localStorage.getItem(state.key))
      return current && typeof current === 'object' && !Array.isArray(current) ? current : {}
    } catch {
      return {}
    }
  }

  function store(change, retry) {
    const next = { ...readDevice(), ...change }
    try {
      localStorage.setItem(state.key, JSON.stringify(next))
    } catch {
      displayError(
        'Could not save on this device.',
        retry ||
          (() => {
            if (store(change)) {
              state.error = null
              paint()
            }
          }),
      )
      return false
    }
    state.device = next
    return true
  }

  async function refresh() {
    if (signedOut) return
    const cycle = ++generation
    let data
    try {
      data = await sdk.query('workspace')
    } catch {
      if (cycle !== generation) return
      reset()
      displayError('Your desktop is offline. Reconnect and try again.', refresh)
      return
    }
    if (cycle !== generation) return
    if (!data?.ok || !data.scope) {
      reset()
      displayError(data?.error || 'Desktop is unavailable.', refresh)
      return
    }
    const first = state.data?.scope !== data.scope
    if (first) {
      if (state.data) reset()
      state.key = 'pana-desktop:' + sdk.id + ':' + data.scope
      state.device = readDevice()
    }
    state.data = data
    syncReferences(state)
    if (state.pending?.sync && data.synced !== state.pending.before) state.pending = null
    if (state.pending?.request) {
      const status = data.requests[state.pending.request]
      if (status && status !== 'pending') state.pending.status = status
    }
    await syncDesks(state, first)
    if (state.data === data) return reconcileDelivery(state)
  }

  async function perform(work, retry = () => perform(work)) {
    if (state.busy || !state.data) return
    const startedIn = sessionId
    const active = () => startedIn === sessionId
    state.busy = true
    state.error = null
    paint()
    try {
      await work(active)
    } catch (error) {
      if (active()) displayError(error.userMessage || 'Could not connect to Pana. Try again.', retry)
    } finally {
      if (active()) {
        state.busy = false
        paint()
      }
    }
  }

  async function send(name, payload) {
    const result = await sdk.sendEvent(name, payload)
    if (!result?.ok) {
      const error = new Error()
      error.userMessage = result?.error || 'Could not save the change.'
      throw error
    }
    return result
  }

  // Only the host can switch tricks and establish the target's session.
  // Older SDKs have no openTrick. Never turn a launch into an implicit chat request.
  function launch(id) {
    if (state.busy || !state.data || !state.app(id)) return
    dismissToast()
    const offerCard = () => state.show({ type: 'launch', id })
    if (typeof sdk.openTrick !== 'function') return offerCard()
    perform(
      async (active) => {
        try {
          await sdk.openTrick(id)
        } catch (error) {
          if (!active()) return
          if (error?.code === 'unsupported') return offerCard()
          if (error?.code === 'unavailable' || error?.code === 'denied') {
            await refresh()
            if (active()) displayError('This trick is unavailable.')
            return
          }
          throw error
        }
      },
      () => launch(id),
    )
  }

  function ask(options) {
    dismissToast()
    const { sync, id, references } = options
    const origin = options.origin || document.activeElement
    if (state.modal) state.show(null)
    const request = crypto.randomUUID()
    perform(
      async (active) => {
        let text
        if (references) {
          text = `In Pana Desktop (${sdk.id}), help me choose existing Notepad paths and uploads for my desk. Ask which ones if unclear. Verify current owner access, then send only those references with supply_references. No links, copied files or excerpts.`
        } else if (sync) {
          text = `Update my Pana Desktop (${sdk.id}) library. Check my installed, launchable tricks now and use sync_library with their IDs, names and Hugeicons in launcher order. Do not reorder, install or remove anything.`
        } else {
          let result
          try {
            result = await send('request_open', { request, id })
          } catch (error) {
            if (error.userMessage && active()) await refresh()
            throw error
          }
          if (!active()) return
          if (result.status !== 'pending') return refresh()
          text = `In Pana Desktop (${sdk.id}), resolve_request ${request}. Verify current access. Reply with one card to open that exact target, then call card_result for ${request} with status ready, unavailable or failed. Never guess a destination or install anything.`
        }
        state.pending = {
          ...options,
          origin,
          request: sync || references ? null : request,
          before: references ? state.data.refSync : state.data.synced,
          status: 'pending',
          since: Date.now(),
        }
        paint()
        try {
          await sdk.notify(text, { showChat: true })
        } catch (error) {
          if (active()) state.pending = null
          throw error
        }
      },
      () => ask(options),
    )
  }

  function resize() {
    // A sheet reports dismissal after its exit animation. Don't replace it
    // with a fresh preferences dialog or sidebar while it is sliding away.
    if (state.side && !state.modal && document.querySelector('.pana-bottom-sheet[data-closing]'))
      state.openSide(null)
    state.update({ wide: wide.matches, phone: phone.matches, compact: narrow.matches })
  }
  for (const breakpoint of [wide, phone, narrow]) breakpoint.addEventListener('change', resize)
  window.addEventListener('message', (event) => {
    if (event.source !== parent) return
    const { type, trick_id } = event.data || {}
    if (
      type === 'mano-logout' ||
      type === 'mano-auth-changed' ||
      (type === 'mano-access-ended' && (!trick_id || trick_id === sdk.id))
    ) {
      signedOut = type !== 'mano-auth-changed'
      reset()
      if (signedOut) displayError('This desktop is no longer available.')
      else refresh()
    }
    if (type === 'mano-trick-data-changed' && trick_id === sdk.id) refresh()
  })
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh()
  })
  window.addEventListener('online', refresh)
  window.addEventListener('offline', () => {
    reset()
    displayError('Your desktop is offline. Reconnect and try again.', refresh)
  })
  setInterval(() => {
    if (!document.hidden && !state.busy) refresh()
  }, 10000)
  installReferences(state)
  installDesks(state)
  installDelivery(state)
  return Object.assign(state, {
    readDevice,
    dismissToast,
    refresh,
    store,
    perform,
    send,
    displayError,
    launch,
    ask,
    update(change) {
      Object.assign(state, change)
      paint()
    },
    openSide(side, sideSource = null) {
      if (side && !state.side) state.opener = document.activeElement
      const opener = state.opener
      state.update({ side, sideSource, modal: null, error: null })
      if (side)
        requestAnimationFrame(() => {
          const el = document.querySelector('.inbox-panel,dialog[open] .panel-content')
          if (el) {
            el.parentElement.scrollTop = 0
            el.scrollTop = 0
            el.focus?.({ preventScroll: true })
          }
        })
      else if (opener?.isConnected) opener.focus({ preventScroll: true })
    },
    saveEvent(name, payload) {
      return perform(async (active) => {
        await send(name, payload)
        if (active()) await refresh()
      })
    },
    show(modal) {
      if (modal && !state.modal) state.opener = document.activeElement
      state.update({ modal, error: null })
    },
    app(id) {
      return state.data.library.find((item) => item.id === id)
    },
  })
}
