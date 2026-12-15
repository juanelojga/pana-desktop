import type { Session } from '../state/session.svelte'
import type { Workspace, Snapshot } from '../types/workspace'
import type { Desk, Shortcut } from '../types/desk'

// No owner paths, display names, tickets or excerpt text in device storage.
export function installReferences(m: Session, signal: AbortSignal) {
  document.addEventListener(
    'visibilitychange',
    () => {
      if (!document.hidden || !m.data) return
      m.data = { ...m.data, refs: [], channels: null }
      m.clearAccess()
    },
    { signal },
  )
}

export function syncReferences(m: Session, data: Workspace): Snapshot {
  clearTimeout(m.expiry)
  const now = Date.now()
  const refs = data.refs.map((item) => ({
    ...item,
    deadline: now + (item.expires - data.serverTime) * 1000,
  }))
  const snapshot = { ...data, refs }
  if (refs.length) {
    const first = Math.min(...refs.map((r) => r.deadline))
    m.expiry = setTimeout(
      () => {
        if (m.data?.refs !== refs) return
        m.data = { ...m.data, refs: refs.filter((r) => r.deadline > Date.now()) }
        void m.refresh()
      },
      Math.max(0, first - now),
    )
  }
  if (m.pending?.references && data.refSync !== m.pending.before) m.pending = null
  return snapshot
}

// Inserting a new absolute-path link is the public SDK contract. Wait for the
// SDK to authorize this element. Never manufacture or cache an access URL.
function authorizedLink(anchor: HTMLAnchorElement, file: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const path = '/api/media/' + encodeURIComponent(file)
    const observer = new MutationObserver(() => {
      if (anchor.origin === location.origin && anchor.pathname === path && anchor.search)
        finish(true)
    })
    const timer = setTimeout(() => finish(false), 6500)
    const stop = () => finish(false)
    function finish(ok: boolean) {
      clearTimeout(timer)
      signal.removeEventListener('abort', stop)
      observer.disconnect()
      if (ok) resolve()
      else reject(new Error('No media permission'))
    }
    signal.addEventListener('abort', stop, { once: true })
    anchor.hidden = true
    anchor.href = path
    anchor.referrerPolicy = 'no-referrer'
    observer.observe(anchor, { attributes: true, attributeFilter: ['href'] })
    document.body.appendChild(anchor)
  })
}

export function download(m: Session, desk: Desk, item: Shortcut) {
  const ref = item.ref
  return m.perform(async (active) => {
    const payload = { desk: desk.id, item: item.id, ref }
    const result = await m.sdk.query('media_target', payload)
    if (!active()) return
    if (!result?.ok || result.revision !== m.reference(ref)?.revision) {
      await m.refresh()
      if (active()) m.displayError('Check access to the file and try again.')
      return
    }
    const anchor = document.createElement('a')
    anchor.download = result.name
    const controller = (m.media = new AbortController())
    const { signal } = controller
    try {
      await authorizedLink(anchor, result.file, signal)
      const options: RequestInit = {
        cache: 'no-store',
        redirect: 'error',
        referrerPolicy: 'no-referrer',
        signal,
      }
      let response = await fetch(anchor.href, { ...options, method: 'HEAD' })
      if ([405, 501].includes(response.status)) {
        response = await fetch(anchor.href, { ...options, headers: { Range: 'bytes=0-0' } })
        await response.body?.cancel()
      }
      if (!active() || signal.aborted) return
      if ([401, 403, 404, 410].includes(response.status)) {
        if (m.data) m.data = { ...m.data, refs: m.data.refs.filter((r) => r.id !== ref) }
        await m.send('invalidate_reference', { ref, revision: String(result.revision) })
        if (active()) await m.refresh()
        if (active())
          m.displayError(
            response.status < 404
              ? 'File access was denied.'
              : 'The upload is no longer available.',
          )
        return
      }
      if (!response.ok) throw Error('Media unavailable')
      if (m.reference(ref)?.revision !== result.revision || m.desk()?.id !== desk.id) return
      anchor.click()
    } finally {
      anchor.remove()
      if (m.media === controller) m.media = null
    }
  })
}
