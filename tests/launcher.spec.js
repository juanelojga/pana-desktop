import {
  test,
  expect,
  button,
  menu,
  apps,
  launchTargets,
  probes,
  inspect,
  capture,
  pin,
  expectMenuAt,
} from './trick.js'
const favorites = (page) => page.getByRole('navigation', { name: 'Favorites' })
const pinsPanel = (page) => page.getByRole('tabpanel', { name: 'Favorites' })
const section = (page, name) => page.getByRole('tab', { name, exact: true })

test.describe('01.2 native launch contract', () => {
  test.use({ hasTouch: true, viewport: { width: 1440, height: 900 } })

  for (const theme of ['light', 'dark'])
    test('each entry point sends only the installed ID once in ' + theme, async ({ page, desktop }) => {
      const launches = []
      const expected = []
      await page.exposeFunction('testOpenTrick', (...args) => {
        launches.push(args)
      })
      await desktop.sync(launchTargets)
      const { desk } = await desktop.edit({ kind: 'create', name: 'Studio' })
      for (const [i, app] of launchTargets.entries())
        await desktop.edit({ kind: 'add', desk, rev: i + 1, ref: 't:' + app.id })
      await desktop.seedDevice(page, { pins: launchTargets.map((app) => app.id) })
      await desktop.open(page, '?theme=' + theme)

      async function checkLaunches(container, activate) {
        for (const { name, id } of launchTargets) {
          const tile = button(container, 'Open ' + name)
          await activate(tile, name)
          expected.push([id])
          await expect.poll(() => launches).toEqual(expected)
          await expect(tile).toBeEnabled()
          await expect(page.getByRole('dialog')).toHaveCount(0)
          expect(desktop.calls).not.toContain('request_open')
          expect(desktop.messages).toEqual([])
        }
      }

      const main = page.getByRole('main')
      await checkLaunches(main, (tile) => tile.click())
      const search = page.getByRole('searchbox')
      await checkLaunches(main, async (tile, name) => {
        await search.fill(name.slice(0, 4))
        await search.press('ArrowDown')
        await expect(tile).toBeFocused()
        await page.keyboard.press('Enter')
      })
      await capture(page, '01-sdk-search')
      await section(page, 'Favorites').click()
      await checkLaunches(pinsPanel(page), (tile) => tile.press('Space'))
      await page.goto(new URL('?desk=' + desk, page.url()).href)
      await expect(main.getByRole('heading', { name: 'Studio' })).toBeVisible()
      await checkLaunches(main, (tile) => tile.press('Enter'))
      await page.setViewportSize({ width: 375, height: 812 })
      await expect(favorites(page).getByRole('heading')).toHaveCount(0)
      await checkLaunches(favorites(page), (tile) => tile.tap())
      await capture(page, '01-sdk-dock')
    })
})

test('01.1 pins are independent of the library, persistent and local', async ({
  page,
  browser,
  desktop,
}) => {
  await desktop.sync()
  await desktop.open()
  await pin(page, 'Notepad')
  await pin(page, 'Todo Lists')
  await section(page, 'Favorites').click()
  await button(page, 'Move Todo Lists up').press('Enter')
  await page.reload()
  await section(page, 'Favorites').click()
  await expect(pinsPanel(page).getByRole('button', { name: /^Open / })).toHaveText([
    'Todo Lists',
    'Notepad',
  ])
  await expect((await desktop.call('workspace')).library).toEqual(apps)
  const other = await browser.newPage()
  await desktop.open(other)
  await section(other, 'Favorites').click()
  await expect(pinsPanel(other).getByText('No favorites yet')).toBeVisible()
  await other.close()
  await button(page, 'Unpin Notepad').click()
  await expect(pinsPanel(page).getByRole('button', { name: /^Open / })).toHaveCount(1)
})

test('01.2–3 tiles, menus, favorites and keyboard search use the installed ID without chat', async ({
  desktop,
  page,
}) => {
  const launches = []
  await page.exposeFunction('testOpenTrick', (id) => launches.push(id))
  await desktop.sync()
  await desktop.open()
  await button(page, 'Open Todo Lists').click()
  await pin(page, 'Notepad')
  await section(page, 'Favorites').click()
  await button(pinsPanel(page), 'Open Notepad').press('Space')
  await section(page, 'All tricks').click()
  await button(page, 'Manage Whiteboard').click()
  await menu(page, 'Open').click()
  const search = page.getByRole('searchbox')
  await search.fill('desi')
  await search.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect.poll(() => launches).toEqual(['example.0', 'example.1', 'example.2', 'example.4'])
  await expect(button(page, 'Open Design Showcase')).toBeFocused()
  expect(desktop.calls).not.toContain('request_open')
  expect(desktop.messages).toEqual([])
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('01.2–3 without host support, only explicit confirmation requests a card', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.open()
  const input = page.getByRole('searchbox', { name: 'Search tricks' })
  await input.fill('zzz')
  await expect(page.getByText('No matches')).toBeVisible()
  await input.press('Escape')
  await expect(input).toHaveValue('')
  await input.fill('desi')
  await input.press('Enter')
  expect(desktop.messages).toHaveLength(0)
  await input.press('ArrowDown')
  const result = button(page, 'Open Design Showcase')
  await expect(result).toBeFocused()
  await result.press('Enter')
  const fallback = button(page, 'Ask Pana in chat')
  await expect(fallback).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(result).toBeFocused()
  expect(desktop.calls).not.toContain('request_open')
  expect(desktop.messages).toEqual([])
  await result.click()
  await fallback.click()
  await expect.poll(() => desktop.messages.length).toBe(1)
  const [request] = Object.keys((await desktop.call('workspace')).requests)
  expect(desktop.messages[0].msg).toContain(request)
  expect(desktop.messages[0].msg).not.toContain('Design Showcase')
  await desktop.call('card_result', { request, status: 'ready' })
  await desktop.refresh()
  await expect(page.getByText('Your card is in chat')).toBeVisible()
  await button(page, 'Dismiss').click()
  await expect(result).toBeFocused()
  await result.press('Shift+F10')
  await expect(menu(page, 'Pin to favorites')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(result).toBeFocused()
})

test('01.2 pending launches ignore repeat activation and retry only on request', async ({
  desktop,
  page,
}) => {
  let rejectLaunch
  const launches = []
  await page.exposeFunction('testOpenTrick', (id) => {
    launches.push(id)
    if (launches.length === 1) return new Promise((_, reject) => (rejectLaunch = reject))
  })
  await desktop.sync()
  await desktop.open()
  const tile = button(page, 'Open Whiteboard')
  await tile.click()
  await expect(tile).toHaveAttribute('aria-disabled', 'true')
  await tile.press('Enter')
  await expect.poll(() => launches).toEqual(['example.2'])
  rejectLaunch(new Error('Failed'))
  await button(page, 'Try again').click()
  await expect.poll(() => launches).toEqual(['example.2', 'example.2'])
  await expect(tile).toBeEnabled()
  expect(desktop.messages).toEqual([])
  expect(desktop.calls).not.toContain('request_open')
})

test('01.2 reconnect discards an old launch while a new one is pending for the same account', async ({
  desktop,
  page,
}) => {
  await page.addInitScript(() => {
    window.launches = []
    window.testOpenTrick = (id) =>
      new Promise((resolve, reject) => window.launches.push({ id, resolve, reject }))
  })
  await desktop.sync(launchTargets)
  await desktop.open()
  await button(page, 'Open Claude Connector').click()
  await page.evaluate(() => window.dispatchEvent(new Event('offline')))
  await expect(page.getByText(/Your desktop is offline/)).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  const tile = button(page, 'Open Design Showcase')
  await tile.click()
  await page.evaluate(() => window.launches[0].reject({ code: 'unsupported' }))
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(tile).toHaveAttribute('aria-disabled', 'true')
  await tile.press('Enter')
  await page.evaluate(() => window.launches[1].resolve())
  await expect(tile).toBeEnabled()
  expect(await page.evaluate(() => window.launches.map(({ id }) => id))).toEqual([
    'example.claude-connector',
    'example.design-showcase',
  ])
  expect(desktop.calls).not.toContain('request_open')
  expect(desktop.messages).toEqual([])
})

test('01.4 an unavailable launch refreshes the stale pin without opening another trick', async ({
  desktop,
  page,
}) => {
  await page.addInitScript(() => {
    window.launches = []
    window.testOpenTrick = async (id) => {
      window.launches.push(id)
      throw Object.assign(new Error(), { code: 'unavailable' })
    }
  })
  await desktop.sync(launchTargets)
  await desktop.seedDevice(page, { pins: ['example.claude-connector'] })
  await desktop.open()
  await section(page, 'Favorites').click()
  const pin = button(pinsPanel(page), 'Open Claude Connector')
  await expect(pin).toBeVisible()
  await desktop.sync([launchTargets[1]])
  await pin.click()
  await expect(page.getByText('This trick is unavailable.')).toBeVisible()
  await expect(button(pinsPanel(page), 'Unavailable')).toBeDisabled()
  await expect(page.getByText('Claude Connector')).toHaveCount(0)
  await expect(page.getByRole('dialog')).toHaveCount(0)
  expect(await page.evaluate(() => window.launches)).toEqual(['example.claude-connector'])
  expect(desktop.calls).not.toContain('request_open')
  expect(desktop.messages).toEqual([])
})

test('01.4 host denial cannot request a card, and a stale fallback loses its action', async ({
  desktop,
  page,
}) => {
  await page.addInitScript(() => {
    window.testOpenTrick = async (id) => {
      const code = id === 'example.0' ? 'denied' : 'unsupported'
      throw Object.assign(new Error(), { code })
    }
  })
  await desktop.sync()
  await desktop.open()
  await button(page, 'Open Todo Lists').click()
  await expect(page.getByText('This trick is unavailable.')).toBeVisible()
  await expect(button(page, 'Ask Pana in chat')).toHaveCount(0)
  await button(page, 'Open Whiteboard').click()
  await expect(button(page, 'Ask Pana in chat')).toBeVisible()
  await desktop.sync([apps[0]])
  await desktop.refresh()
  await expect(page.getByRole('dialog', { name: 'Trick unavailable' })).toBeVisible()
  await expect(button(page, 'Ask Pana in chat')).toHaveCount(0)
  await expect(page.getByText(/Whiteboard/)).toHaveCount(0)
  expect(desktop.messages).toEqual([])
  expect(desktop.calls).not.toContain('request_open')
})

test('01.4 failed local write, retry, stale pin and account switch', async ({ desktop, page }) => {
  await desktop.sync()
  await desktop.open()
  await page.evaluate(() => {
    const set = Storage.prototype.setItem
    Storage.prototype.setItem = function () {
      Storage.prototype.setItem = set
      throw new Error('No space')
    }
  })
  await pin(page, 'Notepad')
  await expect(page.getByRole('alert')).toBeVisible()
  await button(page, 'Try again').click()
  await section(page, 'Favorites').click()
  await expect(pinsPanel(page).getByText('Notepad')).toBeVisible()
  await desktop.sync([apps[0]])
  await desktop.refresh()
  await expect(pinsPanel(page).getByRole('button', { name: 'Unavailable', exact: true })).toBeDisabled()
  await expect(page.getByText('Notepad')).toHaveCount(0)
  desktop.env.TRICK_APP_SUPPORT = desktop.env.HOME + '/second-account'
  await desktop.sync()
  await page.evaluate(() => window.postMessage({ type: 'mano-auth-changed' }, '*'))
  await section(page, 'Favorites').click()
  await expect(pinsPanel(page).getByText('No favorites yet')).toBeVisible()
  await page.evaluate(() => window.postMessage({ type: 'mano-logout' }, '*'))
  await expect(page.getByText('This desktop is no longer available.')).toBeVisible()
  await expect(page.getByText('Todo Lists')).toHaveCount(0)
})

for (const theme of ['light', 'dark'])
  test('01 launcher states ' + theme, async ({ page, desktop }) => {
    await desktop.open(page, '?theme=' + theme)
    await expect(button(page, 'Get my tricks')).toBeVisible()
    await inspect(page, '01-empty')
    await desktop.sync()
    await desktop.refresh()
    await pin(page, 'Todo Lists')
    await pin(page, 'Notepad')
    await inspect(page, '01-library')
    for (const [width, height] of probes) {
      await page.setViewportSize({ width, height })
      const tile = button(page, 'Open Whiteboard')
      await tile.click()
      await expect(button(page, 'Ask Pana in chat')).toBeVisible()
      await capture(page, '01-launch-options')
      await button(page, 'Cancel').click()
      await expect(tile).toBeFocused()
    }
    await page.setViewportSize({ width: 1440, height: 900 })
    await button(page, 'Edit').press('Enter')
    await section(page, 'Favorites').click()
    await button(page, 'Move Notepad up').focus()
    await inspect(page, '01-edit')
    await section(page, 'All tricks').click()
    await page.getByRole('searchbox').fill('White')
    for (const [width, height] of probes) {
      await page.setViewportSize({ width, height })
      const trigger = button(page, 'Manage Whiteboard')
      await trigger.press('Enter')
      await expect(menu(page, 'Pin to favorites')).toBeVisible()
      await expectMenuAt(trigger)
      await capture(page, '01-search')
      await page.keyboard.press('Escape')
    }
    desktop.fail = 'workspace'
    await desktop.refresh()
    await expect(button(page, 'Try again')).toBeVisible()
    await inspect(page, '01-offline')
    desktop.fail = null
    await button(page, 'Try again').click()
    await expect(button(page, 'Manage Whiteboard')).toBeVisible()
  })

test('01 a completed refresh keeps the open search menu attached to its result', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.open()
  await page.getByRole('searchbox').fill('White')
  await button(page, 'Refresh tricks with Pana').click()
  await expect(page.getByText('Waiting for Pana')).toBeVisible()
  const trigger = button(page, 'Manage Whiteboard')
  await trigger.press('Enter')
  await expectMenuAt(trigger)
  await desktop.sync()
  await desktop.refresh()
  await expect(page.getByText('Waiting for Pana')).toHaveCount(0)
  await expectMenuAt(trigger)
  await expect(menu(page, 'Open')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})

test('launcher art follows purpose across search, pins and mobile Favorites', async ({
  desktop,
  page,
}) => {
  const items = [
    { id: 'work.daily', name: 'Daily Checklist', icon: 'grid-view' },
    { id: 'work.personal', name: 'Mis tareas', icon: 'grid-view' },
    { id: 'work.meeting', name: 'Meeting Notes', icon: 'file-01' },
    { id: 'work.planner', name: 'Planner', icon: 'calendar-03' },
    { id: 'work.team-chat', name: 'Team', icon: 'grid-view' },
    { id: 'work.unknown', name: 'Zeta', icon: 'unknown' },
  ]
  await desktop.sync(items)
  await desktop.open()
  const library = page.locator('.library')
  const symbols = ['tasks', 'tasks', 'notes', 'calendar', 'chat', 'initial']
  for (const [i, item] of items.entries()) {
    const icon = button(library, 'Open ' + item.name).locator('.trick-icon')
    await expect(icon).toHaveAttribute('data-symbol', symbols[i])
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(library.locator('.trick-icon text')).toHaveText('Z')
  await pin(page, 'Meeting Notes')
  await page.getByRole('searchbox').fill('meeting')
  await expect(library.locator('.trick-icon')).toHaveAttribute('data-symbol', 'notes')
  await section(page, 'Favorites').click()
  await expect(pinsPanel(page).locator('.trick-icon')).toHaveAttribute('data-symbol', 'notes')
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(pinsPanel(page).locator('.trick-icon')).toHaveAttribute('data-symbol', 'notes')
})

test('compact tiles fit without a duplicate favorites dock', async ({ desktop, page }) => {
  await desktop.sync()
  await desktop.seedDevice(page, { pins: apps.slice(0, 4).map((app) => app.id) })
  await desktop.open()
  const tiles = page.locator('.library .tile')
  await expect(tiles).toHaveCount(apps.length)
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height, columns] of [[1360, 850, 5], [375, 812, 2]]) {
    await page.setViewportSize({ width, height })
    const boxes = await tiles.evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect()))
    expect(boxes.filter((box) => box.y === boxes[0].y)).toHaveLength(columns)
    if (columns === 2) {
      await expect(page.locator('.dock')).toHaveCount(0)
      expect(boxes.at(-1).bottom).toBeLessThan(height)
    }
  }
})

test('Home follows local pins, opens installed IDs and remembers the selected start view', async ({
  page,
  desktop,
}) => {
  const launches = []
  await page.exposeFunction('testOpenTrick', (id) => launches.push(id))
  await desktop.sync()
  await desktop.open()
  const views = page.getByRole('navigation', { name: 'Desktop views' })
  await expect(views.getByRole('button')).toHaveText(['Home', 'Configuration'])
  await button(views, 'Home').click()
  await button(page, 'Choose tricks').click()
  await pin(page, 'Whiteboard')
  await pin(page, 'Notepad')
  await button(views, 'Home').click()
  await page.reload()
  await expect(button(views, 'Home')).toHaveAttribute('aria-current', 'true')
  await expect(favorites(page).locator('.app-label')).toHaveText(['Whiteboard', 'Notepad'])
  await button(favorites(page), 'Open Whiteboard').press('Enter')
  await expect.poll(() => launches).toEqual(['example.2'])
  expect(desktop.messages).toEqual([])
  await button(page, 'Manage favorites').click()
  await button(page, 'Move Notepad up').click()
  await page.keyboard.press('Escape')
  await expect(button(page, 'Manage favorites')).toBeFocused()
  await expect(favorites(page).locator('.app-label')).toHaveText(['Notepad', 'Whiteboard'])
  await desktop.sync(apps.slice(2))
  await desktop.refresh()
  await expect(button(favorites(page), 'Unavailable')).toBeDisabled()
  for (const [width, height] of [[1282, 1277], [1440, 900], [375, 812]]) {
    await page.setViewportSize({ width, height })
    await button(views, 'Home').click()
    const tabs = await views.boundingBox()
    const inbox = await button(page, 'Inbox').boundingBox()
    await button(views, 'Configuration').click()
    await expect(views).toBeVisible()
    expect(await views.boundingBox()).toMatchObject({ x: tabs.x, y: tabs.y })
    expect(await button(page, 'Inbox').boundingBox()).toEqual(inbox)
  }
  await page.reload()
  await expect(button(views, 'Configuration')).toHaveAttribute('aria-current', 'true')
})

for (const theme of ['light', 'dark'])
  test('Home shows five favorite shortcuts across viewport sizes in ' + theme, async ({
    page,
    desktop,
  }) => {
    const items = ['Backstage', 'TuGestion', 'Whiteboard', 'Engineering Loop', 'keypaste'].map(
      (name, i) => ({ id: 'example.' + i, name, icon: 'grid-view' }),
    )
    await desktop.sync(items)
    const { desk } = await desktop.edit({ kind: 'create', name: 'Favorites' })
    for (const [i, item] of items.entries())
      await desktop.edit({ kind: 'add', desk, rev: i + 1, ref: 't:' + item.id })
    await desktop.seedDevice(page, { startOnHome: true, pins: items.map((a) => a.id) })
    await desktop.open(page, '?theme=' + theme)
    await expect(favorites(page).locator('.app-label')).toHaveText(items.map((a) => a.name))
    await expect(page.locator('time')).toBeVisible()
    await inspect(page, '01-home', [...probes, [320, 568], [280, 410]])
    const symbols = ['tools', 'dashboard', 'paint', 'code', 'key']
    const artwork = (root) => root.locator('.shortcut-art svg').evaluateAll(
      (nodes) => nodes.map((node) => node.dataset.symbol),
    )
    expect(await artwork(favorites(page))).toEqual(symbols)
    await button(page, 'Add favorites').click()
    await expect(button(page, 'Done')).toBeVisible()
    await page.goto(new URL('?desk=' + desk + '&theme=' + theme, page.url()).href)
    const board = page.locator('.desk-board')
    await expect(board).toBeVisible()
    expect(await artwork(board)).toEqual(symbols)
    await inspect(page, '01-favorite-desk', [[607, 800], [375, 812]])
  })

test('Configuration separates trick discovery from managing Home pins', async ({ page, desktop }) => {
  await desktop.sync()
  await desktop.seedDevice(page, { pins: [apps[0].id, apps[1].id] })
  await desktop.open()
  const all = section(page, 'All tricks')
  const saved = section(page, 'Favorites')
  const search = page.getByRole('searchbox')
  await expect(page.getByRole('tab')).toHaveText(['All tricks', 'Favorites'])
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(favorites(page)).toHaveCount(0)
  await button(page, 'Manage Todo Lists').click()
  await expect(menu(page, 'Add to desk')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await search.fill('Todo')
  await all.press('ArrowRight')
  await expect(saved).toBeFocused()
  await expect(saved).toHaveAttribute('aria-selected', 'true')
  await expect(button(page, 'Configuration')).toHaveAttribute('aria-current', 'true')
  await expect(favorites(page)).toHaveCount(0)
  await expect(button(page, 'Add favorites')).toHaveCount(0)
  const rows = pinsPanel(page).locator('.pin')
  await rows.last().locator('.grip').dragTo(rows.first(), { targetPosition: { x: 15, y: 5 } })
  await expect(rows.locator('.app-label')).toHaveText(['Notepad', 'Todo Lists'])
  await page.goBack()
  await expect(search).toHaveValue('Todo')
  await expect(all).toHaveAttribute('tabindex', '0')
  await page.goForward()
  await expect(saved).toHaveAttribute('tabindex', '0')
  await saved.press('Home')
  await expect(all).toBeFocused()
  await all.press('End')
  await expect(saved).toBeFocused()
  await button(page, 'Home').click()
  await expect(favorites(page).locator('.app-label')).toHaveText(['Notepad', 'Todo Lists'])
  await expect(page.getByRole('tablist')).toHaveCount(0)
})
