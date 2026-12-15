import type { Reference } from '../../types/workspace'
import type { Item } from '../../types/desk'
import type { Session } from '../../state/session.svelte'

export function referenceApp(m: Session, ref: string) {
  if (ref.startsWith('t:')) return m.app(ref.slice(2))
  const src = m.reference(ref)
  return src && { name: src.title, icon: src.kind === 'note' ? 'file-01' : 'archive-02' }
}

export function titleOf(m: Session, item: Item | undefined) {
  if (!item) return 'Unavailable'
  return item.children ? item.name : referenceApp(m, item.ref)?.name || 'Unavailable'
}

export function describeReference(src: Reference) {
  if (src.kind === 'note') return src.path
  const date = new Date(src.date + 'T00:00:00Z')
  return (
    'Uploaded ' +
    date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  )
}
