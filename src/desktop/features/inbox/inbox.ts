import { tick } from 'svelte'
import type { Alert } from '../../types/workspace'
import type { Session } from '../../state/session.svelte'

export const modes = [
  { value: 'priority', label: 'Priority' },
  { value: 'inbox', label: 'Inbox only' },
  { value: 'off', label: 'Off' },
]

export function currentRule(m: Session, source: string, category: string) {
  return (
    m.workspace.rules.find((x) => x.source === source && x.category === category)?.mode || 'off'
  )
}

export function read(m: Session, ids: number[]) {
  if (ids.length) m.saveEvent('mark_read', { ids: JSON.stringify(ids) })
}

export function describe(m: Session, item: Alert) {
  const app = item.source?.startsWith('app:') ? m.app(item.source.slice(4)) : null
  if (!item.source || (!app && item.source !== 'desktop')) return { title: 'Unavailable' }
  if (item.category === 'library')
    return {
      title: 'Library updated',
      body: 'The list of installed tricks changed.',
      action: 'Show All tricks',
    }
  if (!app) return { title: 'Unavailable' }
  if (item.category === 'cards')
    return {
      app,
      title: app.name,
      body: item.reply ? 'Your card is in chat.' : 'Pana could not send a card.',
      action: 'Find in All tricks',
    }
  if (item.category === 'listing')
    return {
      app,
      title: app.name,
      body: 'Listing updated in Desktop.',
      action: 'Find in All tricks',
    }
  return { title: 'Unavailable' }
}

export function openAlert(m: Session, item: Alert) {
  m.perform(async (active) => {
    const dest = await m.sdk.query('alert_target', { id: String(item.id) })
    if (!active()) return
    if (!dest?.ok || !dest.source || dest.source !== item.source) {
      await m.refresh()
      if (active()) m.displayError('This update is unavailable.')
      return
    }
    const { app, action } = describe(m, item)
    if (!action) return
    m.update({
      view: 'library',
      unplaced: false,
      side: null,
      modal: null,
      query: app?.name || '',
      editing: false,
    })
    await tick()
    if (!active()) return
    const target = app
      ? Array.from(document.querySelectorAll<HTMLElement>('.library .launch')).find(
          (el) => el.dataset.app === app.id,
        )
      : document.getElementById('all-tricks')
    if (!target) throw Error('Missing destination')
    target.scrollIntoView({ block: 'nearest' })
    requestAnimationFrame(() => target.focus({ preventScroll: true }))
    if (!item.read) {
      await m.send('mark_read', { ids: JSON.stringify([item.id]) })
      if (active()) await m.refresh()
    }
  })
}
