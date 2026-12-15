import { svelte } from '@sveltejs/vite-plugin-svelte'
import { defineConfig } from 'vite'
import { devTrick } from './scripts/dev-trick.mjs'
import { readFileSync } from 'node:fs'

const design = JSON.parse(readFileSync(new URL('./public/design/index.json', import.meta.url)))

// Same dependency order as pana-system-design/scripts/vite/pana-trick.mjs.
// The desktop shell serves the public assets itself and needs no trick SDK.
function assets(ids) {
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
  return { css, js }
}

function panaDesign(ids) {
  const { css, js } = assets(ids)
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

function desktopTrick() {
  const { css, js } = assets([
    'avatar',
    'list',
    'segmentedcontrol',
    'statusdot',
    'iconbutton',
    'tooltip',
    'skeleton',
    'emptystate',
    'banner',
    'toast',
    'textinput',
    'dropdown',
    'contextmenu',
    'drag',
    'dialog',
    'bottomsheet',
    'alertdialog',
    'overflowlist',
    'tabs',
    'checkbox',
    'timeinput',
    'group',
    'selector',
    'switch',
    'badge',
  ])
  return {
    base: './',
    publicDir: false,
    build: {
      outDir: 'com.juanelojga.desktop/gui',
      emptyOutDir: true,
      target: 'es2022',
      modulePreload: false,
      cssCodeSplit: false,
      assetsInlineLimit: 0,
      rolldownOptions: { input: 'src/desktop/main.ts', preserveEntrySignatures: 'strict' },
    },
    plugins: [
      svelte(),
      devTrick(),
      {
        name: 'desktop-package',
        resolveId(id) {
          if (id === 'pana:components') return '\0pana:components'
        },
        load(id) {
          if (id === '\0pana:components')
            return [...css, ...js].map((path) => `import "/public/design/${path}"`).join('\n')
        },
        generateBundle: {
          order: 'post',
          handler(_, bundle) {
            const entry = Object.values(bundle).find((file) => file.isEntry)
            const styles = Object.keys(bundle).filter((path) => path.endsWith('.css'))
            if (!entry || !styles.length) throw Error('Missing trick assets')
            const html = readFileSync('src/desktop/index.html', 'utf8')
              .replace(
                '<!-- styles -->',
                styles.map((path) => `<link rel="stylesheet" href="./${path}">`).join('\n'),
              )
              .replace(
                '<!-- app -->',
                `<script type="module">
      import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js';
      import { start } from './${entry.fileName}';
      start(Trick({ id: location.pathname.split('/')[2] }));
    </script>`,
              )
            this.emitFile({ type: 'asset', fileName: 'index.html', source: html })
          },
        },
      },
    ],
  }
}

export default defineConfig(({ mode }) =>
  mode === 'trick'
    ? desktopTrick()
    : {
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
      },
)
