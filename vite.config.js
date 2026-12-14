import { defineConfig } from 'vite'
import { readFileSync } from 'node:fs'

const design = JSON.parse(readFileSync(new URL('./public/design/index.json', import.meta.url)))

// Same dependency order as pana-system-design/scripts/vite/pana-trick.mjs.
// The desktop shell serves the public assets itself and needs no trick SDK.
function panaDesign(ids) {
  const resolved = new Set()
  function visit(id) {
    if (resolved.has(id)) return
    const component = design.components[id]
    if (!component) throw new Error(`Unknown Pana component "${id}"`)
    component.requires.forEach(visit)
    resolved.add(id)
  }
  ids.forEach(visit)
  const components = [...resolved].map((id) => design.components[id])
  const css = components.flatMap((component) => component.css)
  const js = [...design.base.js, 'js/pana-icons.js', ...components.flatMap((component) => component.js)]
  const tags = [
    ...css.map((path) => `<link rel="stylesheet" href="/design/${path}">`),
    ...js.map((path) => `<script src="/design/${path}"></script>`),
  ]
  return {
    name: 'pana-design',
    transformIndexHtml: {
      order: 'pre',
      handler: (html) => html.replace('<!-- pana:design -->', tags.join('\n    ')),
    },
  }
}

export default defineConfig({
  plugins: [
    panaDesign([
      'sidenav',
      'iconbutton',
      'textinput',
      'card',
      'badge',
      'bottomsheet',
      'commandpalette',
      'segmentedcontrol',
      'switch',
      'slider',
      'toast',
      'tooltip',
      'markdown',
      'emptystate',
    ]),
  ],
  server: {
    // The local Linux workspace can exhaust its inotify watch quota.
    watch: process.platform === 'linux' ? { usePolling: true, interval: 350 } : {},
  },
})
