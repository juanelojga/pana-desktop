// No owner paths, display names, tickets or excerpt text in device storage.
export function installReferences(m) {
  m.reference = (ref) => m.data?.refs.find((r) => r.id === ref && r.deadline > Date.now())
  m.clearAccess = () => {
    clearTimeout(m.expiry)
    m.media?.abort()
    m.media = null
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || !m.data) return
    m.data.refs = []
    m.clearAccess()
    m.paint()
  })
}

export function syncReferences(m) {
  clearTimeout(m.expiry)
  const snapshot = m.data
  const now = Date.now()
  for (const item of snapshot.refs) {
    item.deadline = now + (item.expires - snapshot.serverTime) * 1000
  }
  if (snapshot.refs.length) {
    const first = Math.min(...snapshot.refs.map((r) => r.deadline))
    m.expiry = setTimeout(
      () => {
        if (m.data !== snapshot) return
        snapshot.refs = snapshot.refs.filter((r) => r.deadline > Date.now())
        m.paint()
        m.refresh()
      },
      Math.max(0, first - now),
    )
  }
  if (m.pending?.references && snapshot.refSync !== m.pending.before) m.pending = null
}

// Inserting a new absolute-path link is the public SDK contract. Wait for the
// SDK to authorize this element. Never manufacture or cache an access URL.
function authorizedLink(anchor, file, signal) {
  return new Promise((resolve, reject) => {
    const path = '/api/media/' + encodeURIComponent(file)
    const observer = new MutationObserver(() => {
      if (anchor.origin === location.origin && anchor.pathname === path && anchor.search) finish(true)
    })
    const timer = setTimeout(() => finish(false), 6500)
    const stop = () => finish(false)
    function finish(ok) {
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

export function download(m, desk, item) {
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
      const options = { cache: 'no-store', redirect: 'error', referrerPolicy: 'no-referrer', signal }
      let response = await fetch(anchor.href, { ...options, method: 'HEAD' })
      if ([405, 501].includes(response.status)) {
        response = await fetch(anchor.href, { ...options, headers: { Range: 'bytes=0-0' } })
        await response.body?.cancel()
      }
      if (!active() || signal.aborted) return
      if ([401, 403, 404, 410].includes(response.status)) {
        m.data.refs = m.data.refs.filter((r) => r.id !== ref)
        m.paint()
        await m.send('invalidate_reference', { ref, revision: String(result.revision) })
        if (active()) await m.refresh()
        if (active())
          m.displayError(
            response.status < 404 ? 'File access was denied.' : 'The upload is no longer available.',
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
