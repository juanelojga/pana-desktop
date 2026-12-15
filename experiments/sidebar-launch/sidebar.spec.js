import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import { test as base, expect, dir, launchTargets, button, menu } from '../../tests/trick.js'

const extension = fileURLToPath(new URL('./extension', import.meta.url))
const staging = 'https://stage.dontfuckwithsancho.com'
const origin = 'https://fixture.stage.dontfuckwithsancho.com'
const [connector, showcase] = launchTargets
const channels = { id: 'com.adolfo.channels', name: 'Channels', icon: 'message-01' }
const sharedHost = 'team.stage.dontfuckwithsancho.com'
const sharedKey = 'collab:' + sharedHost + '/' + channels.id

// Only the host is simulated. The iframe uses the packaged GUI and temporary owner handlers.
function shell(src) {
  return `<!doctype html>
    <nav id="desktop-tricks-list">
      <button class="desktop-app-button" data-open-app="${new URL(src).pathname.split('/')[2]}">Desktop</button>
      <button class="desktop-app-button is-collab" data-collab="1" data-open-app="${sharedKey}"
        data-app-url="https://${sharedHost}/tricks/${channels.id}/">Shared Channels</button>
      ${[channels, ...launchTargets].map(({ id, name }) =>
        `<button class="desktop-app-button" data-open-app="${id}">${name}</button>`).join('')}
    </nav>
    <section class="app-fullwindow visible">
      <header class="app-fullwindow-chrome"></header>
      <iframe class="app-fullwindow-iframe" width="1000" height="710" src="${src}"></iframe>
    </section>
    <script>
      window.launches = []
      document.querySelector('nav').addEventListener('click', event => {
        const { openApp: id, appUrl } = event.target.closest('button').dataset
        launches.push(id)
        if (document.body.dataset.navigate)
          document.querySelector('iframe').src = appUrl || '${origin}/tricks/' + id + '/'
      }, true)
    </script>`
}

const test = base.extend({
  enabled: true,
  page: async ({ enabled }, use) => {
    const context = await chromium.launchPersistentContext('', {
      channel: 'chromium',
      headless: true,
      hasTouch: true,
      args: enabled ? ['--disable-extensions-except=' + extension, '--load-extension=' + extension] : [],
    })
    try {
      await context.route('**/*', route => route.abort())
      await use(context.pages()[0])
    } finally {
      await context.close()
    }
  },
  open: async ({ page, desktop }, use) => {
    await desktop.sync(launchTargets)
    await use(async ({ tab = page, parent = staging, source = origin, id = dir } = {}) => {
      await desktop.serve(tab, source, id)
      await tab.route(parent + '/', route => route.fulfill({
        contentType: 'text/html',
        body: shell(source + '/tricks/' + id + '/'),
      }))
      await tab.goto(parent)
      const frame = tab.frameLocator('iframe')
      await expect(button(frame.getByRole('main'), 'Open Claude Connector')).toBeVisible()
      return frame
    })
    expect(desktop.calls).not.toContain('request_open')
    expect(desktop.messages).toEqual([])
  },
})

const history = page => page.evaluate(() => window.launches)
const tile = (frame, app = connector) => button(frame.getByRole('main'), 'Open ' + app.name)

for (const [name, change] of [
  ['missing button', b => b.remove()],
  ['duplicate ID', b => b.after(b.cloneNode(true))],
  ['disabled duplicate', b => b.after(Object.assign(b.cloneNode(true), { disabled: true }))],
  ['disabled button', b => b.disabled = true],
  ['ARIA-disabled button', b => b.setAttribute('aria-disabled', 'true')],
  ['hidden button', b => b.hidden = true],
  ['inert sidebar', b => b.parentNode.inert = true],
  ['hidden sidebar', b => b.parentNode.hidden = true],
  ['transparent sidebar', b => b.parentNode.style.opacity = '0'],
  ['collapsed sidebar', b => b.parentNode.style.transform = 'translateX(-100%)'],
  ['Edit apps', b => b.parentNode.classList.add('is-trick-edit')],
]) {
  test(name + ' leaves focus on the tile and launches nothing', async ({ page, open }) => {
    const frame = await open()
    await button(page, 'Claude Connector').evaluate(change)
    await tile(frame).click()
    const message = name === 'Edit apps' ? /Finish editing apps/ : /No matching app/
    await expect(frame.getByRole('status').filter({ hasText: message })).toBeVisible()
    await expect(tile(frame)).toBeFocused()
    await expect(frame.getByRole('dialog')).toHaveCount(0)
    expect(await history(page)).toEqual([])
  })
}

test('both installed IDs launch once from each Desktop entry point', async ({ page, desktop, open }) => {
  const { desk } = await desktop.edit({ kind: 'create', name: 'Studio' })
  for (const [i, app] of launchTargets.entries())
    await desktop.edit({ kind: 'add', desk, rev: i + 1, ref: 't:' + app.id })
  await desktop.seedDevice(page, { pins: launchTargets.map(app => app.id) })
  const frame = await open()
  const favorites = frame.getByRole('navigation', { name: 'Favorites' })
  const search = frame.getByRole('searchbox')
  const expected = []
  async function check(activate) {
    for (const app of launchTargets) {
      await activate(app)
      expected.push(app.id)
      await expect.poll(() => history(page)).toEqual(expected)
      await expect(frame.getByRole('dialog')).toHaveCount(0)
    }
  }
  await check(app => tile(frame, app).click())
  await check(async app => {
    await search.fill(app.name.slice(0, 4))
    await search.press('ArrowDown')
    await expect(tile(frame, app)).toBeFocused()
    await page.keyboard.press('Enter')
  })
  await button(frame, 'Home').click()
  await check(app => button(favorites, 'Open ' + app.name).press('Space'))
  await page.locator('iframe').evaluate((el, id) => el.src += '?desk=' + id, desk)
  await check(app => tile(frame, app).press('Enter'))
  await page.locator('iframe').evaluate(el => el.width = '375')
  await expect(favorites.getByRole('heading')).toHaveCount(0)
  await check(app => button(favorites, 'Open ' + app.name).tap())
})

async function sharedChannels(page, desktop, open) {
  await desktop.seedDevice(page, { channels: true })
  await desktop.call('request_channels', { request: 'test' })
  await desktop.call('supply_channels', {
    request: 'test', status: 'ready', share: 'verified-share', items: '[]',
  })
  const frame = await open()
  await button(frame, 'Home').click()
  return frame
}

test('View all messages opens shared Channels once and returns to Desktop', async ({ page, desktop, open }) => {
  const frame = await sharedChannels(page, desktop, open)
  await page.route('https://' + sharedHost + '/tricks/' + channels.id + '/', route =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Shared Channels</h1>' }))
  await page.locator('body').evaluate(el => el.dataset.navigate = 'yes')
  await button(frame, 'View all messages').click()
  await expect(frame.getByRole('heading', { name: 'Shared Channels' })).toBeVisible()
  await button(page, 'Back to Desktop').click()
  await expect(button(frame, 'View all messages')).toBeVisible()
  expect(await history(page)).toEqual([sharedKey, dir])
})

test('View all messages uses the installed Channels entry instead of the SDK or share', async ({ page, desktop, open }) => {
  const launches = []
  await page.exposeFunction('testOpenTrick', id => launches.push(id))
  await desktop.sync([...launchTargets, channels])
  const frame = await open()
  await button(frame, 'Home').click()
  await button(frame, 'View all messages').press('Enter')
  await expect.poll(() => history(page)).toEqual([channels.id])
  await expect(frame.getByRole('dialog')).toHaveCount(0)
  expect(launches).toEqual([])
})

for (const [reason, change] of [
  ['missing share', entry => entry.remove()],
  ['mismatched host', entry => entry.dataset.appUrl = entry.dataset.appUrl.replace('team.', 'other.')],
  ['multiple shares', entry => {
    const other = entry.cloneNode(true)
    other.dataset.openApp = entry.dataset.openApp.replace('team.', 'other.')
    other.dataset.appUrl = entry.dataset.appUrl.replace('team.', 'other.')
    other.disabled = true
    entry.after(other)
  }],
]) {
  test('View all messages avoids a wrong Channels launch with ' + reason, async ({ page, desktop, open }) => {
    const frame = await sharedChannels(page, desktop, open)
    await button(page, 'Shared Channels').evaluate(change)
    const view = button(frame, 'View all messages')
    await view.click()
    await expect(frame.getByText(/No matching app/)).toBeVisible()
    await expect(view).toBeFocused()
    expect(await history(page)).toEqual([])
  })
}

test('Preview opens one simulated target in the originating tab only', async ({ page, open }) => {
  const other = await page.context().newPage()
  await open({ tab: other })
  await page.bringToFront()
  const frame = await open({ id: dir + '.beta' })
  await page.route(origin + '/tricks/' + showcase.id + '/', route =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Design Showcase</h1>' }))
  await page.locator('body').evaluate(el => el.dataset.navigate = 'yes')
  await tile(frame, showcase).click()
  await expect(frame.getByRole('heading', { name: 'Design Showcase' })).toBeVisible()
  expect(await history(page)).toEqual([showcase.id])
  expect(await history(other)).toEqual([])
})

test.describe('disabled extension', () => {
  test.use({ enabled: false })
  test('shared Channels keeps its explicit card fallback', async ({ page, desktop, open }) => {
    const frame = await sharedChannels(page, desktop, open)
    await button(frame, 'View all messages').click()
    await expect(button(frame, 'Ask Pana in chat')).toBeVisible()
    expect(await history(page)).toEqual([])
  })

  test('the installed fallback still offers a card without requesting one', async ({ page, open }) => {
    const frame = await open()
    await tile(frame).click()
    await expect(button(frame, 'Ask Pana in chat')).toBeVisible()
    await button(frame, 'Cancel').click()
    await expect(tile(frame)).toBeFocused()
    expect(await history(page)).toEqual([])
  })
})

for (const [name, options] of [
  ['unrelated parent', { parent: 'https://example.test' }],
  ['unrelated origin', { source: 'https://other.test' }],
  ['unrelated trick', { id: 'example.other' }],
  ['extra subdomain', { source: 'https://other.fixture.stage.dontfuckwithsancho.com' }],
]) {
  test(name + ' keeps its original click handler', async ({ page, open }) => {
    const frame = await open(options)
    await tile(frame).click()
    await expect(button(frame, 'Ask Pana in chat')).toBeVisible()
    expect(await history(page)).toEqual([])
  })
}

test('synthetic clicks and context menus never activate the sidebar', async ({ page, open }) => {
  const frame = await open()
  await tile(frame).evaluate(el => el.click())
  await button(frame, 'Cancel').click()
  await tile(frame).click({ button: 'right' })
  await expect(menu(frame, 'Pin to favorites')).toBeVisible()
  await page.keyboard.press('Escape')
  await tile(frame).press('Shift+F10')
  await expect(menu(frame, 'Pin to favorites')).toBeVisible()
  await page.keyboard.press('Escape')
  expect(await history(page)).toEqual([])
})

test('holding and releasing a trusted touch preserves the menu without launching', async ({ page, open }) => {
  const frame = await open()
  const { x, y, width, height } = await tile(frame).boundingBox()
  const input = await page.context().newCDPSession(page)
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
  })
  await expect(menu(frame, 'Pin to favorites')).toBeVisible()
  await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await menu(frame, 'Pin to favorites').tap()
  await expect(frame.getByText('Pinned to favorites')).toBeVisible()
  await expect(frame.getByRole('dialog')).toHaveCount(0)
  expect(await history(page)).toEqual([])
})

test('scrolls a long visible sidebar to an available target before clicking', async ({ page, open }) => {
  const frame = await open()
  await page.locator('nav').evaluate(rail => {
    rail.style.cssText = 'height:60px;overflow-y:auto'
    rail.lastElementChild.style.cssText = 'display:block;margin-top:150px'
  })
  const target = button(page, 'Design Showcase')
  await expect(target).not.toBeInViewport()
  await tile(frame, showcase).click()
  await expect(target).toBeInViewport()
  expect(await history(page)).toEqual([showcase.id])
  await expect(frame.getByRole('dialog')).toHaveCount(0)
})

test('leaving Edit apps on iframe focus does not turn the same press into a launch', async ({ page, open }) => {
  const frame = await open()
  await page.locator('nav').evaluate(rail => {
    rail.classList.add('is-trick-edit')
    rail.firstElementChild.focus()
    rail.firstElementChild.addEventListener('blur', () => rail.classList.remove('is-trick-edit'))
  })
  await tile(frame).click()
  await expect(frame.getByText(/Finish editing apps/)).toBeVisible()
  expect(await history(page)).toEqual([])
  await tile(frame).click()
  await expect.poll(() => history(page)).toEqual([connector.id])
})

for (const id of [dir, dir + '.beta']) {
  test('Back to Desktop reopens only the originating installation ' + id, async ({ page, open }) => {
    const frame = await open({ id })
    const back = button(page, 'Back to Desktop')
    await expect(back).toHaveCount(0)
    await page.route(origin + '/tricks/' + connector.id + '/', route =>
      route.fulfill({ contentType: 'text/html', body: '<h1>Claude Connector</h1>' }))
    await page.locator('body').evaluate(el => el.dataset.navigate = 'yes')
    await tile(frame).click()
    await expect(frame.getByRole('heading', { name: 'Claude Connector' })).toBeVisible()
    await expect(back).toBeVisible()
    await button(page, 'Desktop').evaluate(el => el.disabled = true)
    await back.click()
    await expect(page.getByRole('status')).toContainText('Desktop')
    expect(await history(page)).toEqual([connector.id])
    await button(page, 'Desktop').evaluate(el => el.disabled = false)
    await back.press('Enter')
    await expect(tile(frame)).toBeVisible()
    await expect(back).toHaveCount(0)
    expect(await history(page)).toEqual([connector.id, id])
  })
}

test('closing the launched trick clears the return control for later manual opens', async ({ page, open }) => {
  const frame = await open()
  const back = button(page, 'Back to Desktop')
  await page.route(origin + '/tricks/' + showcase.id + '/', route =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Design Showcase</h1>' }))
  await page.locator('body').evaluate(el => el.dataset.navigate = 'yes')
  await tile(frame, showcase).click()
  await expect(back).toBeVisible()
  await page.locator('section').evaluate(el => el.classList.remove('visible'))
  await expect(back).toHaveCount(0)
  await page.locator('section').evaluate(el => el.classList.add('visible'))
  await expect(back).toHaveCount(0)
  expect(await history(page)).toEqual([showcase.id])
})
