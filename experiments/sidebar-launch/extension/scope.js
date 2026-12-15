// Chrome match patterns allow deeper subdomains and paths. Check the document
// before intercepting a click, and independently check Chrome's message sender.
function isDesktop(source) {
  return /^https:\/\/[a-z0-9-]+\.stage\.dontfuckwithsancho\.com$/.test(source.origin) &&
    /^\/tricks\/com\.juanelojga\.desktop(?:\.beta)?\/(?:index\.html)?$/.test(source.pathname)
}
