// Server order is membership order. Only this device owns positions and holes.
export function slots(layout, desk) {
  const remaining = new Set(desk.items.map((item) => item.id))
  const saved = Array.isArray(layout) ? layout : []
  const groups = new Map(
    desk.items
      .filter((i) => i.children?.length && !saved.includes(i.id))
      .map((i) => [i.children[0].id, i.id]),
  )
  const order = saved.map((id) => {
    const key = groups.get(id) || id
    return remaining.delete(key) ? key : null
  })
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
    unplaced: m.unplaced,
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
    unplaced: !!view.unplaced,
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

export function stackLayout(order, stack) {
  const ids = order.slice()
  const start = ids.indexOf(stack.id)
  if (start < 0) return ids
  ids[start] = null
  // Use the stack slot first. Then use free slots, never displace another item.
  stack.children.forEach((child, index) => {
    const hole = index ? ids.indexOf(null) : start
    ids[hole < 0 ? ids.length : hole] = child.id
  })
  return ids
}

function adjustLayouts(m, record, result) {
  const layouts = { ...m.device.layouts, ...record.intent?.layouts }
  const prior = {}
  for (const desk of m.data.desks) {
    if (desk.id !== result.desk && !layouts[desk.id]) continue
    const known = m.device.layouts?.[desk.id] || []
    if (record.kind === 'group' && record.desk === desk.id && known.includes(record.intent.first)) {
      layouts[desk.id] = known.map((id) => (id === record.intent.first ? result.focus : id))
    }
    layouts[desk.id] = slots(layouts[desk.id], desk)
    if (JSON.stringify(known) !== JSON.stringify(layouts[desk.id])) prior[desk.id] = known
  }
  return { layouts, prior }
}

export function undo(m) {
  const last = m.device.undo
  if (!last || m.busy) return
  if (last.original) m.edit({ kind: 'undo', original: last.original }, { layouts: last.layouts })
  else {
    const desk = m.desk(last.desk)
    if (!desk) return
    const layouts = { ...m.device.layouts, [desk.id]: slots(last.layouts[desk.id], desk) }
    if (m.store({ layouts, undo: null }, () => undo(m))) {
      m.dismissToast()
      m.update({ error: null, modal: null })
    }
  }
}

function offerUndo(m, message) {
  m.dismissToast()
  m.toast = PanaToast.show({ message, action: 'Undo', duration: 6500, onAction: () => undo(m) })
}

export function reposition(m, desk, id, index, approved = false) {
  const order = slots(m.device.layouts?.[desk.id], desk)
  const source = order.indexOf(id)
  if (
    source < 0 ||
    !Number.isInteger(index) ||
    index < 0 ||
    index > order.length ||
    index > 999 ||
    source === index
  )
    return
  if (order[index] && !approved) {
    m.show({ type: 'swap', id, index, displaced: order[index] })
    return
  }
  const next = order.slice()
  next[source] = next[index] || null
  next[index] = id
  const layouts = { ...m.device.layouts, [desk.id]: next }
  const previous = { desk: desk.id, layouts: { [desk.id]: order } }
  if (!m.store({ layouts, undo: previous }, () => reposition(m, desk, id, index))) return
  m.update({ modal: null, error: null })
  offerUndo(m, 'Position saved on this device')
  restore({ focus: id })
}

function completed(m, record, result) {
  const { layouts, prior } = adjustLayouts(m, record, result)
  const change = { outbox: null, layouts }
  if (result.undoable) change.undo = { original: result.operation, layouts: prior }
  if (record.kind === 'undo') change.undo = null
  if (!m.store(change, () => completed(m, record, result))) return
  if (m.desk(result.desk)) m.visit('desk', result.desk, result.focus)
  else m.visit('list')
  if (result.undoable)
    offerUndo(
      m,
      record.kind === 'finish'
        ? 'Desk archived'
        : record.kind === 'restore'
          ? 'Desk restored'
          : 'Desk updated',
    )
  else if (record.kind === 'undo') m.dismissToast()
  if (result.duplicate) m.update({ notice: 'Already on this desk.' })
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
  if (m.view === 'desk' && current(m, m.deskId)) {
    const desk = m.desk()
    m.selection = (m.selection || []).filter((id) => desk.items.some((i) => i.id === id && !i.children))
    if (!desk.items.some((i) => i.id === m.expanded)) m.expanded = null
  }
  if (m.view === 'desk' && !m.busy && !m.device.outbox) {
    const known = m.device.layouts?.[m.deskId]
    const order = slots(known, current(m, m.deskId))
    if (JSON.stringify(order) !== JSON.stringify(known))
      m.store({ layouts: { ...m.device.layouts, [m.deskId]: order } })
  }
}

function submit(m, change, intent = {}, operation = crypto.randomUUID()) {
  const record = { operation, kind: change.kind, desk: change.desk, intent }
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
    m.paint()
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
