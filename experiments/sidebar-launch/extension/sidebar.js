// Staging clears the edit class as focus moves into Desktop, before click.
// Remember only the time so a subsequent deliberate press can proceed.
let editBlur = 0
window.addEventListener('blur', () => {
  if (document.getElementById('desktop-tricks-list')?.classList.contains('is-trick-edit'))
    editBlur = performance.timeOrigin + performance.now()
}, true)

function visible(element) {
  return element && !element.closest('[inert], [hidden], [aria-hidden="true"]') &&
    element.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })
}

function pressSidebar(id, started) {
  const rail = document.getElementById('desktop-tricks-list')
  if (!visible(rail)) return 'missing'
  if (rail.classList.contains('is-trick-edit') || started <= editBlur) return 'edit'

  // Count duplicates before checking availability. Never guess by display name.
  const matches = Array.from(rail.querySelectorAll('button.desktop-app-button[data-open-app]'))
    .filter(el => el.dataset.openApp === id)
  if (matches.length !== 1) return 'missing'
  const [target] = matches
  if (!visible(target) || target.closest(':disabled, [aria-disabled="true"]')) return 'missing'

  // Desktop can be many rows below the requested trick. Scroll only the rail,
  // without opening a collapsed sidebar or moving the host page.
  const bounds = rail.getBoundingClientRect()
  const button = target.getBoundingClientRect()
  if ((button.top < bounds.top || button.bottom > bounds.bottom) &&
      ['auto', 'scroll'].includes(getComputedStyle(rail).overflowY)) {
    rail.scrollBy({ top: button.top - bounds.top + (button.height - bounds.height) / 2, behavior: 'instant' })
  }
  // A collapsed rail can keep its layout while clipped or translated off screen.
  const { x, y, width, height } = target.getBoundingClientRect()
  if (!target.contains(document.elementFromPoint(x + width / 2, y + height / 2))) return 'missing'
  target.click()
  return 'activated'
}

// Pana replaces the iframe on navigation. Keep the return control in the
// host toolbar only while the exact launched trick is showing.
let stopWatching
function offerReturn(panel, id, desktop, sharedOrigin) {
  stopWatching?.()
  const back = document.createElement('button')
  back.type = 'button'
  back.className = 'paco-button'
  // Leave the native refresh button inside the toolbar's leading title inset.
  back.style.paddingInline = '0.45em'
  back.textContent = '← Desktop'
  back.title = 'Back to Desktop'
  back.setAttribute('aria-label', back.title)
  const notice = document.createElement('span')
  notice.setAttribute('role', 'status')
  notice.style.cssText = 'position:absolute;top:100%;left:0;background:Canvas;color:CanvasText'
  let active
  function current() {
    const frame = panel.querySelector('iframe.app-fullwindow-iframe[src]')
    if (!frame || !panel.classList.contains('visible')) return
    const url = new URL(frame.src)
    if (sharedOrigin && url.origin !== sharedOrigin) return
    if (/^https:\/\/[a-z0-9-]+\.stage\.dontfuckwithsancho\.com$/.test(url.origin) &&
        url.pathname.startsWith('/tricks/' + id + '/')) return frame
  }
  const observer = new MutationObserver(update)
  const timeout = setTimeout(stop, 10000)
  function stop() {
    clearTimeout(timeout)
    observer.disconnect()
    back.remove()
    notice.remove()
    stopWatching = undefined
  }
  function update() {
    const frame = current()
    if (active && active !== frame) return stop()
    const toolbar = panel.querySelector('.app-fullwindow-chrome')
    if (!frame || !toolbar || back.isConnected) return
    clearTimeout(timeout)
    active = frame
    toolbar.prepend(back, notice)
  }
  let pressedAt
  back.addEventListener('pointerdown', event => { pressedAt = event.timeStamp })
  back.addEventListener('click', event => {
    if (!event.isTrusted || event.button !== 0 || !active || current() !== active) return
    const started = performance.timeOrigin + (event.detail && pressedAt || event.timeStamp)
    const result = pressSidebar(desktop, started)
    if (result === 'activated') {
      back.disabled = true
      setTimeout(() => { back.disabled = false }, 1500)
    } else {
      notice.textContent = result === 'edit' ? 'Finish editing apps to return to Desktop.' :
        'Desktop is unavailable in the sidebar.'
      setTimeout(() => { notice.textContent = '' }, 5000)
    }
  })
  stopWatching = stop
  observer.observe(panel, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'src'] })
  update()
}

// The sidebar keys shares by host and trick. It does not expose the share ID.
function sharedChannels() {
  const entries = document.querySelectorAll(
    '#desktop-tricks-list button.desktop-app-button[data-open-app^="collab:"][data-open-app$="/com.adolfo.channels"]',
  )
  if (entries.length !== 1) return
  const { openApp, appUrl, collab } = entries[0].dataset
  const host = /^collab:([a-z0-9-]+\.stage\.dontfuckwithsancho\.com)\/com\.adolfo\.channels$/.exec(openApp)?.[1]
  if (!host || collab !== '1') return
  const origin = 'https://' + host
  if (appUrl !== origin + '/tricks/com.adolfo.channels/') return
  return { key: openApp, origin }
}

function activate(request) {
  const frame = document.activeElement
  if (!frame?.matches('iframe.app-fullwindow-iframe[src]') || !visible(frame)) return 'missing'
  const source = new URL(frame.src)
  if (source.origin !== request.origin || source.pathname !== request.path ||
      request.id === source.pathname.split('/')[2]) return 'missing'

  const panel = frame.closest('.app-fullwindow')
  const share = request.shared && sharedChannels()
  if (request.shared && !share) return 'missing'
  const result = pressSidebar(share?.key ?? request.id, request.started)
  if (panel && result === 'activated') offerReturn(panel, request.id, source.pathname.split('/')[2], share?.origin)
  return result
}

chrome.runtime.onMessage.addListener((request, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.tab || request?.action !== 'activate-sidebar') return
  respond(activate(request))
})
