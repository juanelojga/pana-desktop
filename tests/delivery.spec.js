import { test, expect, apps, button, inspect, capture } from './trick.js'

// Emulate an already-granted device in the isolated browser. Never request real permission.
test.beforeEach(async ({ page }) => {
  // Chromium headless reports denied even for a granted BrowserContext.
  await page.addInitScript(() =>
    Object.defineProperty(Notification, 'permission', { configurable: true, get: () => 'granted' }),
  )
})
const banner = (page) => page.getByRole('region', { name: 'Priority update' })
const setting = (page, name) => page.getByRole('switch', { name, exact: true })
const prefs = async (page) => {
  await button(page, 'Inbox').click()
  await button(page, 'Notification preferences').click()
}
async function start(desktop, page, extra = {}) {
  await desktop.sync()
  await desktop.rule('app:example.0', 'listing', 'priority')
  const { cursor } = await desktop.call('workspace')
  await desktop.seedDevice(page, { banners: true, through: cursor, ...extra })
}
async function change(desktop, name = 'Private project') {
  await desktop.sync([{ ...apps[0], name }, ...apps.slice(1)])
  await desktop.refresh()
}
const clock = async (page) => {
  await page.clock.install({ time: new Date('2026-06-01T00:00:00') })
  await page.clock.pauseAt(new Date('2026-06-01T00:00:02'))
}
async function verifyNoRepeat(page, desktop) {
  const n = desktop.calls.length
  await page.clock.fastForward(600001)
  await expect.poll(() => desktop.calls.length).toBeGreaterThan(n)
  await expect
    .poll(() =>
      page.evaluate(() =>
        Object.entries(localStorage)
          .filter(([k]) => k.startsWith('pana-desktop:'))
          .every(([, v]) => !Object.keys(JSON.parse(v).snoozed || {}).length),
      ),
    )
    .toBe(true)
  await expect(banner(page)).toHaveCount(0)
}

test('04.1 live preview, opt-in and no replay on enable', async ({ desktop, page }) => {
  await desktop.sync()
  await desktop.rule('desktop', 'library', 'priority')
  await desktop.sync(apps.slice(1))
  await desktop.open()
  await prefs(page)
  for (const name of ['Priority banners', 'Show details', 'Play sound'])
    await expect(setting(page, name)).not.toBeChecked()
  await setting(page, 'Priority banners').check()
  const preview = page.getByRole('group', { name: 'Preview' })
  await expect(preview).toContainText('New priority update')
  await setting(page, 'Show details').check()
  await expect(preview).toContainText('Example library')
  await expect(preview).toContainText('Silent')
  await setting(page, 'Play sound').check()
  await expect(preview).toContainText('Sound on')
  await button(page, 'Close').click()
  await desktop.refresh()
  await expect(banner(page)).toHaveCount(0)
  expect(desktop.messages).toEqual([])
  expect((await desktop.call('workspace')).inbox).toHaveLength(1)
})
test('04.2 quiet hours across midnight, muted inbox and correlated reply stay silent', async ({
  desktop,
  page,
}) => {
  await clock(page)
  await start(desktop, page, { quiet: true, quietStart: '23:00', quietEnd: '07:00' })
  await desktop.rule('app:example.0', 'cards', 'priority')
  await desktop.rule('desktop', 'library', 'inbox')
  await desktop.open()
  await expect(button(page, 'Inbox')).toBeVisible()
  await change(desktop)
  await expect(page.locator('.unread-count')).toHaveText('2')
  await expect(banner(page)).toHaveCount(0)
  await page.clock.fastForward(8 * 3600000)
  await desktop.call('request_open', { id: apps[0].id, request: 'reply' })
  await desktop.call('card_result', { request: 'reply', status: 'ready' })
  await desktop.refresh()
  await expect(page.locator('.unread-count')).toHaveText('3')
  await expect(banner(page)).toHaveCount(0)
  await change(desktop, 'Second')
  await expect(page.locator('.unread-count')).toHaveText('5')

  await expect(banner(page)).toBeVisible()
  await button(banner(page), 'Dismiss').press('Enter')
  await expect(banner(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.unread-count')).toHaveText('5')
  await expect(banner(page)).toHaveCount(0)
})
test('04.3 snooze survives restart and repeats once after ten minutes', async ({ desktop, page }) => {
  await clock(page)
  await start(desktop, page)
  await desktop.open()
  await expect(button(page, 'Inbox')).toBeVisible()
  await change(desktop)
  await button(banner(page), 'Snooze 10 min').press('Enter')
  await expect(banner(page)).toHaveCount(0)
  await page.reload()
  await expect(page.locator('.unread-count')).toHaveText('1')
  await page.clock.fastForward(599999)
  await expect(banner(page)).toHaveCount(0)
  await page.clock.fastForward(1)
  await expect(banner(page)).toBeVisible()
  await button(banner(page), 'Dismiss').press('Enter')
  await verifyNoRepeat(page, desktop)
})
for (const reason of ['read', 'revoked', 'permission', 'disabled', 'quiet', 'superseded'])
  test('04.3 suppress snoozed after ' + reason, async ({ page, desktop }) => {
    await clock(page)
    await start(desktop, page, { details: true })
    await desktop.open()
    await expect(button(page, 'Inbox')).toBeVisible()
    await change(desktop)
    await expect(banner(page)).toContainText('Private project')
    await button(banner(page), 'Snooze 10 min').press('Enter')
    const { inbox } = await desktop.call('workspace')
    if (reason === 'read') await desktop.call('mark_read', { ids: JSON.stringify([inbox[0].id]) })
    if (reason === 'revoked') await desktop.sync([])
    if (reason === 'superseded') {
      await change(desktop, 'Updated label')
      await expect(banner(page)).toContainText('Updated label')
      await button(banner(page), 'Dismiss').press('Enter')
    }
    if (reason === 'permission')
      await page.evaluate(() =>
        Object.defineProperty(Notification, 'permission', { get: () => 'denied' }),
      )
    if (reason === 'disabled' || reason === 'quiet') {
      await button(page, 'Inbox').press('Enter')
      await button(page, 'Notification preferences').press('Enter')
      await setting(page, reason === 'disabled' ? 'Priority banners' : 'Quiet hours').press('Space')
      await button(page, 'Close').press('Enter')
    }
    await verifyNoRepeat(page, desktop)
    if (reason === 'revoked') await expect(page.getByText('Private project')).toHaveCount(0)
  })
test('04.4 redaction, retained input and failed navigation', async ({ page, desktop }) => {
  await start(desktop, page)
  await desktop.open()
  const input = page.getByRole('searchbox')
  await input.fill('note')
  await change(desktop)
  await expect(banner(page)).toBeVisible()
  await expect(banner(page)).not.toContainText('Private project')
  await expect(input).toBeFocused()
  await expect(input).toHaveValue('note')
  desktop.fail = 'alert_target'
  await button(banner(page), 'Open').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(page.locator('.unread-count')).toHaveText('1')
  desktop.fail = null
  await button(page, 'Try again').click()
  await expect(page.getByRole('searchbox')).toHaveValue('Private project')
  await expect(page.locator('.unread-count')).toHaveCount(0)
  await expect(banner(page)).toHaveCount(0)
})
for (const theme of ['light', 'dark'])
  test('04 priority states ' + theme, async ({ page, desktop }) => {
    await start(desktop, page)
    await desktop.open(page, '?theme=' + theme)
    await page.getByRole('searchbox').fill('note')
    await change(desktop)
    await expect(banner(page)).toBeVisible()
    await inspect(page, '04-banner')
    await button(banner(page), 'Dismiss').click()
    await prefs(page)
    await setting(page, 'Show details').check()
    await inspect(page, '04-preview', undefined, '.example')
    await page.evaluate(() =>
      Object.defineProperty(Notification, 'permission', { get: () => 'denied' }),
    )
    await desktop.refresh()
    await expect(page.getByText('Notifications are blocked')).toBeVisible()
    await inspect(page, '04-denied')
  })
