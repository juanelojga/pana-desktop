import type { Session } from '../state/session.svelte'
import { tick } from 'svelte'
import { DesktopError } from './sdk'
import type { Desk, Stack, Receipt, Change } from '../types/desk'
import type { Device, Layouts, Layout, Outbox, Intent } from '../types/device'
import type { Page, Navigation } from '../types/workspace'

// Server order is membership order. Only this device owns positions and holes.
export function slots(layout: Layout | undefined, desk: Desk) {
  const remaining = new Set(desk.items.map((item) => item.id))
  const saved: Layout = Array.isArray(layout) ? layout : []
  const groups = new Map(
    desk.items
      .filter((i) => i.children?.length && !saved.includes(i.id))
      .map((i) => [i.children![0].id, i.id]),
  )
  const order = saved.map((id) => {
    if (!id) return null
    const key = groups.get(id) || id
    return remaining.delete(key) ? key : null
  })
  return [...order, ...remaining]
}

export function placement(desk: Desk, ref: string) {
  return desk.items.find((item) => (item.children || [item]).some((child) => child.ref === ref))
}

function pageState(m: Session) {
  const focus = m.modal ? m.opener : (document.activeElement as HTMLElement | null)
  return {
    view: m.view,
    deskId: m.deskId,
    draftId: m.draftId,
    query: m.query,
    editing: m.editing,
    top: window.scrollY,
    focus: focus?.dataset?.placement,
    launch: focus?.dataset?.app,
    deskButton: focus?.dataset?.desk,
  }
}

async function restore(view: Partial<Page>) {
  const page = history.state?.desktopPage
  const previous = document.activeElement
  // Let outgoing dialogs finish teardown before restoring the destination.
  await tick()
  requestAnimationFrame(() => {
    // A later navigation owns focus, even if its tab is already mounted.
    if (history.state?.desktopPage !== page) return
    // Keep an active tab or field available for the next keystroke.
    const active = document.activeElement
    if (active?.matches('[role="tab"][aria-selected="true"]')) return
    if (active !== previous && active?.matches('input, textarea, select, [contenteditable]')) return
    const find = (attr: string, key?: string | null) =>
      key &&
      Array.from(document.querySelectorAll<HTMLElement>('[data-' + attr + ']')).find(
        (el) => el.getAttribute('data-' + attr) === key,
      )
    const target =
      find('placement', view.focus) || find('desk', view.deskButton) || find('app', view.launch)
    if (view.top != null) window.scrollTo(0, view.top)
    else if (!target) window.scrollTo(0, 0)
    const node = target || document.querySelector<HTMLElement>('main h1')
    if (target && view.top == null) target.scrollIntoView({ block: 'nearest' })
    node?.focus({ preventScroll: true })
  })
}

function applyView(m: Session, view: Page) {
  const missingDesk = view.view === 'desk' && !m.desk(view.deskId)
  const missingDraft = view.view === 'review' && !m.draft(view.draftId)
  const missing = missingDesk || missingDraft
  Object.assign(m, {
    view: missing ? 'list' : view.view,
    deskId: missing ? null : (view.deskId ?? null),
    draftId: missing ? null : (view.draftId ?? null),
    reviewed: null,
    comparison: null,
    query: view.query || '',
    editing: !!view.editing,
    modal: null,
    side: m.wide ? m.side : null,
    arranging: false,
    selection: [],
    expanded: null,
    error: null,
    notice: missingDesk
      ? 'This desk is unavailable.'
      : missingDraft
        ? 'This draft is unavailable.'
        : null,
  })
}

function cardURL() {
  const url = new URL(location.href)
  url.searchParams.delete('desk')
  url.searchParams.delete('draft')
  return url
}

export function visit(m: Session, next: Navigation) {
  const deskId = next.view === 'desk' ? next.deskId : null
  const draftId = next.view === 'review' ? next.draftId : null
  const card = 'card' in next && next.card
  // Keep names, filters and focus in memory, never in URLs or browser history.
  if (m.view !== next.view || m.deskId !== deskId || m.draftId !== draftId) {
    m.pages.set(history.state?.desktopPage, pageState(m))
    const key = crypto.randomUUID()
    const url = cardURL()
    if (card && deskId) url.searchParams.set('desk', deskId)
    if (card && draftId) url.searchParams.set('draft', draftId)
    if (next.replace) history.replaceState({ desktopPage: key }, '', url)
    else history.pushState({ desktopPage: key }, '', url)
    m.pages.set(key, next)
  }
  applyView(m, next)
  const desk = m.desk()
  if (m.view === 'desk' && desk) {
    const layouts = {
      ...m.device.layouts,
      [desk.id]: slots(m.device.layouts?.[desk.id], desk),
    }
    if (m.device.last !== desk.id || !m.device.layouts?.[desk.id])
      m.store({ last: desk.id, layouts })
  }
  if (card || ('keepFocus' in next && next.keepFocus)) window.scrollTo(0, 0)
  else restore(next)
}

export function stackLayout(order: Layout, stack: Stack) {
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

function adjustLayouts(m: Session, record: Outbox, result: Receipt) {
  const layouts = { ...m.device.layouts, ...record.intent?.layouts }
  const prior: Layouts = {}
  for (const desk of m.workspace.desks) {
    if (desk.id !== result.desk && !layouts[desk.id]) continue
    const known = m.device.layouts?.[desk.id] || []
    if (
      record.kind === 'group' &&
      record.desk === desk.id &&
      record.intent.first &&
      known.includes(record.intent.first)
    ) {
      layouts[desk.id] = known.map((id) =>
        id === record.intent.first ? (result.focus ?? null) : id,
      )
    }
    layouts[desk.id] = slots(layouts[desk.id], desk)
    if (JSON.stringify(known) !== JSON.stringify(layouts[desk.id])) prior[desk.id] = known
  }
  return { layouts, prior }
}

export function undo(m: Session) {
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

function offerUndo(m: Session, message: string) {
  m.dismissToast()
  m.toast = PanaToast.show({ message, action: 'Undo', duration: 6500, onAction: () => undo(m) })
}

export function reposition(m: Session, desk: Desk, id: string, index: number, approved = false) {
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

function completed(m: Session, record: Outbox, result: Receipt) {
  const { layouts, prior } = adjustLayouts(m, record, result)
  const change: Device = { outbox: null, layouts }
  if (result.undoable) change.undo = { original: result.operation, layouts: prior }
  if (record.kind === 'undo') change.undo = null
  if (!m.store(change, () => completed(m, record, result))) return
  const fromDraft = record.kind === 'rewind'
  if (m.desk(result.desk))
    m.visit({
      view: 'desk',
      deskId: result.desk,
      focus: result.focus,
      replace: fromDraft && m.view === 'review',
    })
  else m.visit({ view: 'list' })
  if (fromDraft && m.desk(result.desk)) m.update({ reviewed: result.desk })
  if (result.undoable)
    offerUndo(
      m,
      fromDraft
        ? 'Desk saved'
        : record.kind === 'finish'
          ? 'Desk archived'
          : record.kind === 'restore'
            ? 'Desk restored'
            : 'Desk updated',
    )
  else if (record.kind === 'undo') m.dismissToast()
  if (result.duplicate) m.update({ notice: 'Already on this desk.' })
}

async function recover(m: Session, record: Outbox) {
  const data = m.data
  const result = await m.sdk.query('receipt', { operation: record.operation })
  if (data !== m.data) return
  if (!result?.ok) throw Error('Unknown receipt')
  if (result.found) completed(m, record, result)
  else m.store({ outbox: null })
  return result.found
}

export async function syncDesks(m: Session, first: boolean) {
  if (first) {
    m.pages = new Map()
    const key = crypto.randomUUID()
    const url = new URL(location.href)
    const links = ['desk', 'draft'].flatMap((name) =>
      url.searchParams.getAll(name).map((id) => ({ name, id })),
    )
    history.replaceState({ desktopPage: key }, '', cardURL())
    applyView(
      m,
      links.length
        ? { view: 'list' }
        : m.device.home
          ? { view: m.device.last ? 'desk' : 'list', deskId: m.device.last }
          : { view: m.device.startOnHome ? 'home' : 'library' },
    )
    m.pages.set(key, pageState(m))
    if (links.length) {
      const { name, id } = links[0]
      if (links.length !== 1) m.notice = 'This link is unavailable.'
      else if (name === 'desk' && m.desk(id)) m.visit({ view: 'desk', deskId: id, card: name })
      else if (name === 'draft' && m.draft(id)) m.visit({ view: 'review', draftId: id, card: name })
      else m.notice = name === 'draft' ? 'This draft is unavailable.' : 'This desk is unavailable.'
    }
    const record = m.device.outbox
    if (record) {
      try {
        await recover(m, record)
      } catch {
        m.displayError('Could not verify your last edit.', () =>
          m.perform(() => recover(m, record)),
        )
      }
    }
  } else if (m.view === 'review' && !m.draft(m.draftId) && !m.busy) {
    if (m.device.outbox?.draft === m.draftId) {
      const record = m.device.outbox
      try {
        await recover(m, record)
      } catch {
        m.displayError('Could not verify your last edit.', () =>
          m.perform(() => recover(m, record)),
        )
        return
      }
      if (m.view !== 'review') return
    }
    applyView(m, { view: 'list' })
    m.notice = 'This draft is unavailable.'
  } else if (m.view === 'desk' && !m.desk(m.deskId)) {
    applyView(m, { view: 'list' })
    m.notice = 'This desk is unavailable.'
  }
  const desk = m.desk()
  if (m.view === 'desk' && desk) {
    m.selection = (m.selection || []).filter((id) =>
      desk.items.some((i) => i.id === id && !i.children),
    )
    if (!desk.items.some((i) => i.id === m.expanded)) m.expanded = null
  }
  if (m.view === 'desk' && desk && !m.busy && !m.device.outbox) {
    const known = m.device.layouts?.[desk.id]
    const order = slots(known, desk)
    if (JSON.stringify(order) !== JSON.stringify(known))
      m.store({ layouts: { ...m.device.layouts, [desk.id]: order } })
  }
}

export function submit(
  m: Session,
  change: Change,
  intent: Intent = {},
  operation = crypto.randomUUID(),
) {
  const record: Outbox = {
    operation,
    kind: change.kind,
    desk: 'desk' in change ? change.desk : undefined,
    draft: 'draft' in change ? change.draft : undefined,
    intent,
  }
  const retry = () => submit(m, change, intent, operation)
  return m.perform(async (active) => {
    const last = m.device.outbox
    if (last && last.operation !== operation) {
      const recovered = await recover(m, last)
      if (
        !active() ||
        m.device.outbox ||
        (recovered && record.draft && record.draft === last.draft)
      )
        return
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
      if (active() && error instanceof DesktopError) m.store({ outbox: null })
      throw error
    }
    if (!active()) return
    await m.refresh()
    if (!active()) return
    if (result.conflict) {
      m.store({ outbox: null })
      if (change.kind === 'rewind') {
        if (m.draft(change.draft))
          m.update({ comparison: { name: change.name, desk: result.match } })
        else m.visit({ view: 'list' })
      } else m.show({ type: 'conflict', change, intent })
      return
    }
    completed(m, record, result)
  }, retry)
}

export function installDesks(m: Session, signal: AbortSignal) {
  history.scrollRestoration = 'manual'
  window.addEventListener(
    'popstate',
    (e) => {
      if (!m.data) return
      const view = m.pages.get(e.state?.desktopPage) || { view: 'library' }
      applyView(m, view)
      restore(view)
    },
    { signal },
  )
}
