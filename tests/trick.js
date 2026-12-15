// Isolated transport. All reads and mutations go to the built package's real handlers.
import { test as base, expect } from '@playwright/test'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join, basename } from 'node:path'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'

const exec = promisify(execFile)
export const dir = 'com.juanelojga.desktop'
export const manifest = JSON.parse(readFileSync(dir + '/manifest.json'))
// Synthetic installations. Desktop receives no URL or declared destination.
export const launchTargets = [
  { id: 'example.claude-connector', name: 'Claude Connector', icon: 'grid-view' },
  { id: 'example.design-showcase', name: 'Design Showcase', icon: 'shapes-01' },
]
export const apps = [
  ['Todo Lists', 'checkmark-circle-02'],
  ['Notepad', 'file-01'],
  ['Whiteboard', 'paint-board'],
  ['Routines', 'clock-01'],
  ['Design Showcase', 'shapes-01'],
  ['Backstage', 'wrench-01'],
  ['Calendar', 'calendar-03'],
  ['Mail', 'mail-01'],
  ['Bookmarks', 'bookmark-02'],
  ['Files', 'archive-02'],
  ['Contacts', 'user'],
  ['Settings', 'settings-01'],
].map(([name, icon], i) => ({ id: 'example.' + i, name, icon }))

const sdk = `// Simulate the SDK stamping only dynamically inserted, same-origin media links.
new MutationObserver(()=>{
  for(const a of document.querySelectorAll('a[href^="/api/media/"]')){
    if(!a.search) a.search="?ticket="+crypto.randomUUID()
  }
}).observe(document.documentElement,{childList:true,subtree:true})
export function Trick({ id }) {
  async function send(path, data) {
    const response = await fetch('/tricks/'+id+'/_api/'+path, {
      method:'POST', body: JSON.stringify(data)
    })
    if(!response.ok) throw Error('Request failed')
    return response.json()
  }
  return {id, openTrick: window.testOpenTrick, query:(n,d={})=>send('queries/'+n,d),
    sendEvent:(n,d)=>send('events/'+n,d), notify:(msg,opts)=>send('notify',{msg,opts})}
}`

export const test = base.extend({
  desktop: async ({ page }, use) => {
    const home = mkdtempSync(join(tmpdir(), 'pana-desks-'))
    const errors = []
    const env = {
      HOME: home,
      PATH: process.env.PATH,
      TRICK_APP_SUPPORT: home + '/owner',
      TRICK_ID: dir,
      TRICK_CALLER_ROLE: 'owner',
    }
    const run = (hook, extra = {}) => exec('./' + hook, [], { cwd: dir, env: { ...env, ...extra } })
    async function call(name, data = {}, group = manifest.queries?.[name] ? 'queries' : 'events') {
      const query = group === 'queries'
      const spec = manifest[group]?.[name]
      if (!spec) throw Error('Undeclared handler ' + name)
      const fields = query ? spec.params : spec.schema
      expect(Object.keys(data).sort()).toEqual(Object.keys(fields).sort())
      const input = { [query ? 'TRICK_QUERY' : 'TRICK_EVENT']: name }
      for (const [key, value] of Object.entries(data)) {
        expect(typeof value).toBe(fields[key])
        input[(query ? 'TRICK_PARAM_' : 'TRICK_PAYLOAD_') + key.toUpperCase()] = query
          ? value
          : JSON.stringify(value)
      }
      const { stdout, stderr } = await run(spec.handler, input)
      expect(stderr).toBe('')
      return JSON.parse(stdout)
    }
    let origin = 'https://desktop.test'
    let server
    const desktop = {
      async serveMedia() {
        // Chromium's download manager can bypass page routing. Use a loopback
        // origin to exercise real attachment requests through the browser.
        server = createServer((req, res) => {
          const url = new URL(req.url, origin)
          const ticket = url.searchParams.get('ticket')
          if (!url.pathname.startsWith('/api/media/') || !ticket) {
            res.writeHead(403).end()
            return
          }
          if (req.method === 'HEAD') desktop.mediaChecks.push(ticket)
          res.writeHead(desktop.media, {
            'Content-Type': 'application/pdf',
            'Content-Disposition': 'attachment',
            'Cache-Control': 'no-store',
          })
          res.end('synthetic document')
        })
        await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
        origin = 'http://127.0.0.1:' + server.address().port
      },
      env,
      run,
      call,
      messages: [],
      media: 200,
      mediaChecks: [],
      supply: (...items) => call('supply_references', { items: JSON.stringify(items) }),
      calls: [],
      fail: null,
      drop: null,
      edit: (change, operation = crypto.randomUUID()) =>
        call('edit_desks', { operation, change: JSON.stringify(change) }),
      rule: (source, category, mode) => call('set_rule', { source, category, mode }),
      sync: (items = apps) => call('sync_library', { items: JSON.stringify(items) }),
      async seedDevice(target, preferences) {
        const { scope } = await call('workspace')
        await target.addInitScript(
          ({ key, value }) => {
            if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(value))
          },
          { key: 'pana-desktop:' + dir + ':' + scope, value: preferences },
        )
      },
      // An embedded Desktop is served inside the host's iframe without navigating the host.
      async serve(target, baseURL, id = dir) {
        target.on('pageerror', (err) => errors.push(err.stack || err.message))
        await target.route(baseURL + '/**', async (route) => {
          const path = new URL(route.request().url()).pathname
          const file = path.slice(('/tricks/' + id + '/').length)
          if (server && path.startsWith('/api/media/')) return route.continue()
          if (path === '/sdk/trick.v3.js')
            return route.fulfill({ contentType: 'text/javascript', body: sdk })
          if (!path.startsWith('/tricks/' + id + '/')) return route.fulfill({ status: 404 })
          if (file.startsWith('_api/')) {
            const [, group, name] = file.split('/')
            const data = route.request().postDataJSON()
            if (group === 'notify') {
              desktop.messages.push(data)
              return route.fulfill({ json: {} })
            }
            desktop.calls.push(name)
            if (desktop.fail === name) return route.fulfill({ status: 503 })
            const json = await call(name, data, group)
            if (desktop.drop === name) {
              desktop.drop = null
              return route.abort()
            }
            return route.fulfill({ json })
          }
          if (!file)
            return route.fulfill({
              contentType: 'text/html',
              body: readFileSync(dir + '/gui/index.html', 'utf8').replaceAll('{{CP_BASE_URL}}', baseURL),
            })
          if (file.includes('..')) return route.abort()
          return route.fulfill({ path: join(dir, 'gui', file) })
        })
      },
      async open(target = page, params = '', id = dir) {
        await desktop.serve(target, origin, id)
        await target.goto(origin + '/tricks/' + id + '/' + params)
      },
      refresh: (target) =>
        (target || page).evaluate(() =>
          window.postMessage(
            { type: 'mano-trick-data-changed', trick_id: location.pathname.split('/')[2] },
            '*',
          ),
        ),
    }
    try {
      await run('install.sh')
      await use(desktop)
      expect(errors).toEqual([])
    } finally {
      server?.close()
      rmSync(home, { recursive: true, force: true })
    }
  },
})
export { expect }
export const button = (page, name) => page.getByRole('button', { name, exact: true })
export const menu = (page, name) => page.getByRole('menuitem', { name, exact: true })
export const pin = async (page, name) => {
  await button(page, 'Manage ' + name).click()
  await menu(page, 'Pin to favorites').click()
}
export async function capture(page, label) {
  if (!process.env.DESK_EVIDENCE) return
  const id = basename(process.env.DESK_EVIDENCE)
  if (/^\d\d$/.test(id) && !label.startsWith(id + '-')) return
  const { width, height } = page.viewportSize()
  const theme = await page.locator('html').getAttribute('data-theme')
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({
    path: join(process.env.DESK_EVIDENCE, `${label}-${width}x${height}-${theme}.png`),
    animations: 'disabled',
  })
}
export const probes = [
  [1440, 900],
  [1024, 768],
  [768, 1024],
  [375, 812],
]
export async function inspect(page, label, sizes = probes, reveal) {
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height })
    await page.evaluate(
      () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r()))),
    )
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    if (reveal) await page.locator(reveal).scrollIntoViewIfNeeded()
    await capture(page, label)
  }
}

export async function expectMenuAt(trigger) {
  await expect
    .poll(async () =>
      trigger.evaluate((el) => {
        const rect = el.getBoundingClientRect()
        const popup = document
          .getElementById(el.getAttribute('aria-controls'))
          ?.closest('.pana-menu-layer[data-open]')
          ?.getBoundingClientRect()
        return (
          popup &&
          popup.right <= innerWidth &&
          popup.left >= 0 &&
          popup.bottom <= innerHeight &&
          popup.top >= 0 &&
          popup.left < rect.right &&
          popup.right > rect.left &&
          Math.min(Math.abs(popup.top - rect.bottom), Math.abs(popup.bottom - rect.top)) < 10
        )
      }),
    )
    .toBe(true)
}
