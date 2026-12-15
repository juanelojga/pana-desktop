// Isolated transport. All reads and mutations go to the built package's real handlers.
import { test as base, expect } from '@playwright/test'
import { promisify } from 'node:util'
import { execFile } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { join, basename } from 'node:path'
import { tmpdir } from 'node:os'

const exec = promisify(execFile)
export const dir = 'com.juanelojga.desktop'
export const manifest = JSON.parse(readFileSync(dir + '/manifest.json'))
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

const sdk = `export function Trick({ id }) {
  async function send(path, data) {
    const response = await fetch('/tricks/'+id+'/_api/'+path, {
      method:'POST', body: JSON.stringify(data)
    })
    if(!response.ok) throw Error('Request failed')
    return response.json()
  }
  return {id, query:(n,d={})=>send('queries/'+n,d),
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
    const desktop = {
      env,
      run,
      call,
      messages: [],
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
      async open(target = page, params = '', id = dir) {
        target.on('pageerror', (err) => errors.push(err.stack || err.message))
        await target.route('https://desktop.test/**', async (route) => {
          const path = new URL(route.request().url()).pathname
          const file = path.slice(('/tricks/' + id + '/').length)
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
              body: readFileSync(dir + '/gui/index.html', 'utf8').replaceAll(
                '{{CP_BASE_URL}}',
                'https://desktop.test',
              ),
            })
          if (file.includes('..')) return route.abort()
          return route.fulfill({ path: join(dir, 'gui', file) })
        })
        await target.goto('https://desktop.test/tricks/' + id + '/' + params)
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
