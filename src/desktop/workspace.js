// Server order is membership order. Only this device owns positions and holes.
export function slots(layout, desk) {
  const remaining = new Set(desk.items.map((item) => item.id))
  const saved = Array.isArray(layout) ? layout : []
  const order = saved.map((id) => (remaining.delete(id) ? id : null))
  return [...order, ...remaining]
}

export function placement(desk, ref) {
  return desk.items.find((item) => (item.children || [item]).some((child) => child.ref === ref))
}

function current(m, id) {
  return m.data?.desks.find((d) => !d.archived && d.id === id)
}

function pageState(m) {
  const focus = m.modal ? m.opener : document.activeElement
  return {
    view: m.view,
    deskId: m.deskId,
    query: m.query,
    editing: m.editing,
    top: window.scrollY,
    focus: focus?.dataset?.placement,
    launch: focus?.dataset?.app,
    deskButton: focus?.dataset?.desk,
  }
}

function restore(view) {
  requestAnimationFrame(() => {
    const find = (attr, key) =>
      key &&
      Array.from(document.querySelectorAll('[data-' + attr + ']')).find(
        (el) => el.getAttribute('data-' + attr) === key,
      )
    const target =
      find('placement', view.focus) || find('desk', view.deskButton) || find('app', view.launch)
    if (view.top != null) window.scrollTo(0, view.top)
    else if (!target) window.scrollTo(0, 0)
    const node = target || document.querySelector('main h1')
    if (target && view.top == null) node.scrollIntoView({ block: 'nearest' })
    node?.focus({ preventScroll: true })
  })
}

function applyView(m, view) {
  const missing = view.view === 'desk' && !current(m, view.deskId)
  Object.assign(m, {
    view: missing ? 'list' : view.view,
    deskId: missing ? null : view.deskId,
    query: view.query || '',
    editing: !!view.editing,
    modal: null,
    side: m.wide ? m.side : null,
    arranging: false,
    selection: [],
    expanded: null,
    conflict: null,
    error: null,
    notice: missing ? 'This desk is unavailable.' : null,
  })
}

function visit(m, view, deskId, focus, extra = {}) {
  const next = { view, deskId, focus, ...extra }
  // Keep names, filters and focus in memory, never in URLs or browser history.
  if (m.view !== view || m.deskId !== deskId) {
    m.pages.set(history.state?.desktopPage, pageState(m))
    const key = crypto.randomUUID()
    history.pushState({ desktopPage: key }, '')
    m.pages.set(key, next)
  }
  applyView(m, next)
  if (m.view === 'desk') {
    const layouts = {
      ...m.device.layouts,
      [deskId]: slots(m.device.layouts?.[deskId], current(m, deskId)),
    }
    if (m.device.last !== deskId || !m.device.layouts?.[deskId]) m.store({ last: deskId, layouts })
  }
  m.paint()
  restore(next)
}

function adjustLayouts(m, record, result) {
  const layouts = { ...m.device.layouts }
  for (const desk of m.data.desks) {
    if (desk.id === result.desk || layouts[desk.id]) layouts[desk.id] = slots(layouts[desk.id], desk)
  }
  return layouts
}

function completed(m, record, result) {
  const layouts = adjustLayouts(m, record, result)
  if (!m.store({ outbox: null, layouts }, () => completed(m, record, result))) return
  m.visit('desk', result.desk, result.focus)
}

async function recover(m, record) {
  const data = m.data
  const result = await m.sdk.query('receipt', { operation: record.operation })
  if (data !== m.data) return
  if (!result?.ok) throw Error('Unknown receipt')
  if (result.found) completed(m, record, result)
  else m.store({ outbox: null })
}

export async function syncDesks(m, first) {
  if (first) {
    m.pages = new Map()
    const key = crypto.randomUUID()
    history.replaceState({ desktopPage: key }, '')
    applyView(
      m,
      m.device.home
        ? { view: m.device.last ? 'desk' : 'list', deskId: m.device.last }
        : { view: 'library' },
    )
    m.pages.set(key, pageState(m))
    if (m.device.outbox) {
      try {
        await recover(m, m.device.outbox)
      } catch {
        m.displayError('Could not verify your last edit.', () =>
          m.perform(() => recover(m, m.device.outbox)),
        )
      }
    }
  } else if (m.view === 'desk' && !current(m, m.deskId)) {
    applyView(m, { view: 'list' })
    m.notice = 'This desk is unavailable.'
  }
  if (m.view === 'desk' && !m.busy && !m.device.outbox) {
    const known = m.device.layouts?.[m.deskId]
    const order = slots(known, current(m, m.deskId))
    if (JSON.stringify(order) !== JSON.stringify(known))
      m.store({ layouts: { ...m.device.layouts, [m.deskId]: order } })
  }
}

function submit(m, change, intent = {}, operation = crypto.randomUUID()) {
  const record = { operation, kind: change.kind, intent }
  const retry = () => submit(m, change, intent, operation)
  return m.perform(async (active) => {
    const last = m.device.outbox
    if (last && last.operation !== operation) {
      await recover(m, last)
      if (!active() || m.device.outbox) return
      await m.refresh()
      if (!active()) return
    }
    // Persist only the operation identity and local slot intent. On a lost reply
    // the receipt is authoritative. It is safe to retry with the same identity.
    if (!m.store({ outbox: record }, retry)) return
    let result
    try {
      result = await m.send('edit_desks', { operation, change: JSON.stringify(change) })
    } catch (error) {
      if (active() && error.userMessage) m.store({ outbox: null })
      throw error
    }
    if (!active()) return
    await m.refresh()
    if (!active()) return
    if (result.conflict) {
      m.store({ outbox: null })
      m.show({ type: 'conflict', change, intent })
      return
    }
    completed(m, record, result)
  }, retry)
}

export function installDesks(m) {
  m.visit = (...args) => visit(m, ...args)
  m.desk = (id = m.deskId) => current(m, id)
  m.edit = (change, intent) => submit(m, change, intent)
  history.scrollRestoration = 'manual'
  window.addEventListener('popstate', (e) => {
    if (!m.data) return
    const view = m.pages.get(e.state?.desktopPage) || { view: 'library' }
    applyView(m, view)
    m.paint()
    restore(view)
  })
}
