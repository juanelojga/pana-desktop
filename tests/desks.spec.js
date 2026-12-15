import { test, expect, apps, button, menu, inspect, capture, probes } from './trick.js'

const title = (page, name) => page.getByRole('heading', { name, exact: true })
const desk = (page) => page.locator('.desk-board')
const dialog = (page) => page.getByRole('dialog')
async function create(page, name) {
  if (await desk(page).isVisible()) {
    await button(page, 'Desk options').click()
    await menu(page, 'New desk').click()
  } else await button(page, 'New desk').click()
  await expect(button(page, 'Create desk')).toBeDisabled()
  await page.getByLabel('Desk name').fill(name)
  await button(page, 'Create desk').click()
  await expect(title(page, name)).toBeVisible()
}
async function add(page, app) {
  await button(page, 'Add').click()
  await button(dialog(page), 'Add ' + app).click()
  await expect(button(desk(page), 'Open ' + app)).toBeVisible()
}
async function manage(page, app, action) {
  await button(desk(page), 'Manage ' + app).click()
  await menu(page, action).click()
}
test('05.1–2 initial home, explicit preference and stable rename', async ({ page, desktop }) => {
  await desktop.sync()
  await desktop.seedDevice(page, { home: true, pins: [apps[0].id] })
  await desktop.open()
  await page.getByRole('switch', { name: 'Start with Desks' }).uncheck()
  await create(page, 'Trip')
  const {
    desks: [trip],
  } = await desktop.call('workspace')
  await button(page, 'Desk options').click()
  await menu(page, 'Rename desk').click()
  await page.getByLabel('Desk name').fill('  ')
  await expect(button(page, 'Save changes')).toBeDisabled()
  await page.getByLabel('Desk name').fill('Cuenca')
  await button(page, 'Save changes').click()
  await expect(title(page, 'Cuenca')).toBeVisible()
  expect((await desktop.call('workspace')).desks[0].id).toBe(trip.id)
  await page.reload()
  await expect(title(page, 'All tricks')).toBeVisible()
  await page.goto(new URL('?desk=' + trip.id, page.url()).href)
  await expect(title(page, 'Cuenca')).toBeVisible()
  await page.goBack()
  await page.getByRole('switch', { name: 'Start with Desks' }).check()
  await button(page, 'Open Cuenca').click()
  await page.reload()
  await expect(title(page, 'Cuenca')).toBeVisible()
  await create(page, 'Studio')
  await button(page, 'Switch desk').click()
  await menu(page, 'Cuenca').click()
  await expect(title(page, 'Cuenca')).toBeVisible()
  await expect(button(page, 'Open Todo Lists')).toBeVisible()
  await page.goto(new URL('?desk=' + trip.id, page.url()).href)
  await expect(title(page, 'Cuenca')).toBeVisible()
  await page.goBack()
  await page.getByRole('switch', { name: 'Start with Desks' }).uncheck()
  await page.reload()
  await expect(title(page, 'All tricks')).toBeVisible()
  expect((await desktop.call('workspace')).library).toEqual(apps)
})

test('05.3–4 duplicate reveals a placement, and direct launch preserves its desk', async ({
  desktop,
  page,
}) => {
  const launches = []
  await page.exposeFunction('testOpenTrick', (id) => launches.push(id))
  await desktop.sync()
  await desktop.seedDevice(page, { home: true })
  await desktop.open()
  await create(page, 'Cuenca')
  await add(page, 'Todo Lists')
  await create(page, 'Studio')
  await add(page, 'Todo Lists')
  await button(page, 'Add').click()
  await button(dialog(page), 'Show Todo Lists').click()
  const tile = button(desk(page), 'Open Todo Lists')
  await expect(tile).toBeFocused()
  await tile.press('Enter')
  await expect.poll(() => launches).toEqual(['example.0'])
  expect(desktop.messages).toEqual([])
  expect(desktop.calls).not.toContain('request_open')
  await expect(tile).toBeFocused()
  await manage(page, 'Todo Lists', 'Remove from desk')
  await expect(desk(page).getByText('Your desk is empty')).toBeVisible()
  const { desks } = await desktop.call('workspace')
  expect(desks.map((x) => x.items.length)).toEqual([1, 0])
  await button(page, 'Switch desk').click()
  await menu(page, 'Cuenca').click()
  await desktop.sync([])
  await desktop.refresh()
  await expect(button(desk(page), 'Unavailable')).toBeDisabled()
  await expect(desk(page).getByText('Todo Lists')).toHaveCount(0)
})
test('05.5 concurrent rename, two devices and gaps after sync', async ({ desktop, page, browser }) => {
  await desktop.sync()
  const { desk: id } = await desktop.edit({ kind: 'create', name: 'Trip' })
  const first = await desktop.edit({ kind: 'add', desk: id, rev: 1, ref: 't:example.0' })
  const second = await desktop.edit({ kind: 'add', desk: id, rev: 2, ref: 't:example.1' })
  await desktop.seedDevice(page, {
    home: true,
    last: id,
    pins: ['example.1'],
    layouts: { [id]: [second.focus, null, first.focus] },
  })
  await desktop.open()
  const other = await browser.newPage()
  await desktop.seedDevice(other, { home: true })
  await desktop.open(other)
  await button(other, 'Open Trip').click()
  await expect(desk(other).locator('.app-label')).toHaveText(['Todo Lists', 'Notepad'])
  await button(page, 'Desk options').click()
  await menu(page, 'Rename desk').click()
  await page.getByLabel('Desk name').fill('Edited')
  await add(other, 'Routines')
  await button(page, 'Save changes').click()
  await expect(page.getByText('This desk changed')).toBeVisible()
  await expect(page.getByText(/Routines/).first()).toBeVisible()
  await button(page, 'Apply again').click()
  await expect(title(page, 'Edited')).toBeVisible()
  await desktop.refresh(other)
  await expect(title(other, 'Edited')).toBeVisible()
  await expect(desk(page).locator('[data-slot]')).toHaveCount(4)
  await expect(desk(page).locator('[data-slot="1"]')).toBeEmpty()
  await expect(desk(page).locator('.app-label')).toHaveText(['Notepad', 'Todo Lists', 'Routines'])
  await expect(desk(other).locator('.app-label')).toHaveText(['Todo Lists', 'Notepad', 'Routines'])
  await expect(other.getByText('No favorites yet')).toBeVisible()
  await other.close()
})
test('05.5 failed edit, lost acknowledgment, restart and fallback', async ({ desktop, page }) => {
  await desktop.seedDevice(page, { home: true })
  await desktop.open()
  await button(page, 'New desk').click()
  await page.getByLabel('Desk name').fill('Unsent')
  desktop.fail = 'edit_desks'
  await button(page, 'Create desk').click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect((await desktop.call('workspace')).desks).toEqual([])
  desktop.fail = null
  desktop.drop = 'edit_desks'
  await button(page, 'Try again').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.reload()
  await expect(title(page, 'Unsent')).toBeVisible()
  expect((await desktop.call('workspace')).desks).toHaveLength(1)
  const local = await page.evaluate(() => Object.values(localStorage).join(''))
  expect(local).not.toContain('Unsent')
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => k.startsWith('pana-desktop:'))
    localStorage.setItem(key, JSON.stringify({ home: true, last: 'unknown' }))
  })
  await page.reload()
  await expect(title(page, 'Desks')).toBeVisible()
  await expect(page.getByText('This desk is unavailable.')).toBeVisible()
})

for (const theme of ['light', 'dark'])
  test('05 home ' + theme, async ({ page, desktop }) => {
    await desktop.sync()
    await desktop.seedDevice(page, { home: true, pins: ['example.0', 'example.1', 'example.2'] })
    await desktop.open(page, '?theme=' + theme)
    await inspect(page, '05-first')
    const trip = await desktop.edit({ kind: 'create', name: 'Cuenca', subtitle: '18 – 20 December' })
    const studio = await desktop.edit({
      kind: 'create',
      name: 'Studio',
      cover: 'studio',
      subtitle: 'Design and development',
    })
    await desktop.edit({ kind: 'create', name: 'Everyday', cover: 'plain' })
    for (const [i, app] of apps.slice(0, 5).entries())
      await desktop.edit({ kind: 'add', desk: trip.desk, rev: i + 1, ref: 't:' + app.id })
    await desktop.edit({ kind: 'add', desk: studio.desk, rev: 1, ref: 't:example.2' })
    await desktop.refresh()
    await expect(button(page, 'Open Cuenca')).toBeVisible()
    await inspect(page, '05-list')
    await button(page, 'Open Cuenca').click()
    await expect(title(page, 'Cuenca')).toBeVisible()
    await inspect(page, '05-home')
    for (const [width, height] of probes) {
      await page.setViewportSize({ width, height })
      await button(page, 'Switch desk').click()
      await expect(menu(page, 'Studio')).toBeVisible()
      await capture(page, '05-switch')
      if (width !== 375) await page.keyboard.press('Escape')
    }
    await menu(page, 'Studio').click()
    await inspect(page, '05-studio')
    await button(page, 'Switch desk').click()
    await menu(page, 'Everyday').click()
    await inspect(page, '05-fallback')
  })

test('05 host Back restores the previous selection and a new desk includes the initiating shortcut', async ({
  page,
  desktop,
}) => {
  await desktop.sync()
  await desktop.seedDevice(page, { home: true, pins: [apps[0].id] })
  await desktop.open()
  await button(page, 'Open Todo Lists').click({ button: 'right' })
  await menu(page, 'Add to desk').click()
  await button(dialog(page), 'New desk').click()
  await page.getByLabel('Desk name').fill('Travel')
  await button(page, 'Create desk').click()
  await expect(button(desk(page), 'Open Todo Lists')).toBeVisible()
  await page.goBack()
  await expect(title(page, 'Desks')).toBeVisible()
  await button(page, 'Open Travel').click()
  await expect(title(page, 'Travel')).toBeVisible()
  await page.goBack()
  await expect(button(page, 'Open Travel')).toBeFocused()
  expect((await desktop.call('workspace')).desks[0].items).toHaveLength(1)
})
