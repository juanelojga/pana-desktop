importScripts('scope.js')

// Route an installed ID only to the top frame of the sender's own tab.
chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || !sender.tab || !sender.frameId || !sender.url) return
  if (message?.action !== 'launch' || !Number.isFinite(message.started) || typeof message.id !== 'string' ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}$/.test(message.id)) return
  const source = new URL(sender.url)
  if (!isDesktop(source) || sender.origin !== source.origin) return
  const request = {
    action: 'activate-sidebar',
    id: message.id,
    started: message.started,
    origin: source.origin,
    path: source.pathname,
  }
  chrome.tabs.sendMessage(sender.tab.id, request, { frameId: 0 })
    .then(respond, () => respond('missing'))
  return true
})
