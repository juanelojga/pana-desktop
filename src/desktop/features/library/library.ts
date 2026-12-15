import type { Session } from '../../state/session.svelte'

export function pins(m: Session) {
  const ids = Array.isArray(m.device.pins) ? m.device.pins : []
  return [...new Set(ids.filter((id) => typeof id === 'string'))]
}

export function save(m: Session, ids: string[], message: string) {
  if (!m.store({ pins: ids })) return
  m.update({ error: null })
  m.dismissToast()
  m.toast = PanaToast.show({ message, duration: 2400 })
}

export function move(m: Session, id: string, index: number) {
  const next = pins(m)
  if (!next.includes(id) || index < 0 || index >= next.length) return
  next.splice(next.indexOf(id), 1)
  next.splice(index, 0, id)
  save(m, next, 'Favorite moved')
}

export function appActions(m: Session, id: string) {
  const ids = pins(m),
    index = ids.indexOf(id)
  const app = m.app(id)
  const result = []
  if (app) result.push({ label: 'Open', run: () => m.launch(id) })
  if (index < 0 && app)
    result.push({
      label: 'Pin to favorites',
      run: () => {
        if (!m.app(id) || pins(m).includes(id)) return
        save(m, [...pins(m), id], 'Pinned to favorites')
      },
    })
  if (index >= 0) {
    result.push({
      label: 'Unpin',
      run: () =>
        save(
          m,
          pins(m).filter((key) => key !== id),
          'Favorite removed',
        ),
    })
    if (index > 0) result.push({ label: 'Move up', run: () => move(m, id, index - 1) })
    if (index < ids.length - 1)
      result.push({ label: 'Move down', run: () => move(m, id, index + 1) })
  }
  if (app) result.push({ label: 'Notification settings', run: () => m.openSide('source', id) })
  if (app && !m.configuring && m.view !== 'home')
    result.push({ label: 'Add to desk', run: () => m.show({ type: 'place', ref: 't:' + id }) })
  return result
}
