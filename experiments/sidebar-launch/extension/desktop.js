if (isDesktop(location) && window.parent === window.top && window !== window.top &&
    location.ancestorOrigins[0] === 'https://stage.dontfuckwithsancho.com') {
  let busy = false
  // Content scripts have an isolated JS world. Reuse the packaged toast styles
  // without injecting scripts into Desktop or accessing its global objects.
  const region = document.createElement('div')
  region.className = 'pana-toast-region'
  region.setAttribute('aria-live', 'polite')
  function explain(message) {
    const el = document.createElement('div')
    el.className = 'pana-toast'
    el.setAttribute('role', 'status')
    el.textContent = message
    region.replaceChildren(el)
    setTimeout(() => el.remove(), 5000)
  }

  let pressedAt
  window.addEventListener('pointerdown', event => {
    if (event.isTrusted && event.isPrimary) pressedAt = event.timeStamp
  }, true)

  // The target capture listener runs after Desktop's own long-press suppression.
  window.addEventListener('click', event => {
    if (!event.isTrusted || event.button !== 0 || event.defaultPrevented) return
    const tile = event.target.closest?.('#desktop button:is(.launch[data-app], [data-launch-channels])')
    if (!tile || tile.disabled || tile.getAttribute('aria-disabled') === 'true') return
    const { app, launchChannels } = tile.dataset
    const id = launchChannels ? 'com.adolfo.channels' : app
    if (!id) return
    // The host can leave Edit apps between pointerdown and click. Keyboard
    // activation has no pointerdown. Use a common clock across both frames.
    const started = performance.timeOrigin + (event.detail && pressedAt || event.timeStamp)
    const intercept = async click => {
      if (click !== event || click.defaultPrevented || tile.dataset.app !== app ||
          tile.dataset.launchChannels !== launchChannels) return
      click.preventDefault()
      click.stopImmediatePropagation()
      if (busy) return
      busy = true
      if (!region.isConnected) document.body.append(region)
      region.replaceChildren()
      try {
        const result = await chrome.runtime.sendMessage({
          action: 'launch', id, started, shared: launchChannels === 'shared',
        })
        if (result === 'edit') explain('Finish editing apps in Pana, then try again.')
        else if (result !== 'activated') explain('No matching app is available in the Pana sidebar.')
      } catch {
        explain('Reload Pana to reconnect the sidebar.')
      } finally {
        busy = false
      }
    }
    tile.addEventListener('click', intercept, { capture: true, once: true })
    setTimeout(() => tile.removeEventListener('click', intercept, true), 0)
  }, true)
}
