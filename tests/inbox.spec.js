import { test, expect, button, menu, inspect, apps } from './trick.js'

const badge = (page) => page.locator('.unread-count')
const open = async (page) => button(page, 'Inbox').click()
const prefs = async (page) => button(page, 'Notification preferences').click()

async function rule(page, category, mode) {
  const combo = page.getByRole('combobox', { name: category, exact: true })
  await combo.click()
  await page.getByRole('option', { name: mode, exact: true }).click()
  await expect(combo).toHaveText(mode)
}

test('03.1–2 account rules, device visibility and supported sources', async ({
  page,
  browser,
  desktop,
}) => {
  await desktop.sync()
  await desktop.open()
  await open(page)
  await expect(page.getByText('Your inbox is empty')).toBeVisible()
  await prefs(page)
  await rule(page, 'Library changes', 'Priority')
  await page.getByRole('switch', { name: 'Show unread count' }).click()
  await button(page, 'Close').click()
  await button(page, 'Manage Todo Lists').click()
  await menu(page, 'Notification settings').click()
  await expect(page.getByText(/No direct updates/)).toBeVisible()
  await button(page, 'Pin to favorites').click()
  await rule(page, 'Listing changes', 'Inbox only')
  await button(page, 'Close').click()
  const changed = [{ ...apps[0], name: 'My lists' }, ...apps.slice(1)]
  await desktop.sync(changed)
  await desktop.sync(changed)
  await desktop.refresh()
  await open(page)
  await expect(page.getByRole('article')).toHaveCount(2)
  await expect(badge(page)).toHaveCount(0)
  const second = await browser.newPage()
  await desktop.open(second)
  await expect(badge(second)).toHaveText('2')
  await open(second)
  await expect(second.getByRole('article').first()).toContainText('Library updated')
  await expect(second.getByRole('article').last()).toContainText('My lists')
  await prefs(second)
  await expect(second.getByRole('combobox', { name: 'Library changes' })).toHaveText('Priority')
  await second.close()
})

test('03.3–5 only a confirmed local destination or observed set becomes read', async ({
  page,
  browser,
  desktop,
}) => {
  await desktop.rule('desktop', 'library', 'inbox')
  await desktop.sync()
  await desktop.rule('app:example.0', 'listing', 'priority')
  await desktop.sync([{ ...apps[0], name: 'Tasks' }, apps[1]])
  await desktop.open()
  await page.getByRole('tab', { name: 'Favorites' }).click()
  await open(page)
  await expect(badge(page)).toHaveText('3')
  await expect(button(page, 'Open task')).toHaveCount(0)
  desktop.fail = 'alert_target'
  await button(page, 'Find in All tricks').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(badge(page)).toHaveText('3')
  desktop.fail = null
  await button(page, 'Try again').click()
  await expect(page.getByRole('searchbox')).toHaveValue('Tasks')
  await expect(page.getByRole('tab', { name: 'All tricks' })).toHaveAttribute('aria-selected', 'true')
  await expect(badge(page)).toHaveText('2')
  await open(page)
  await desktop.sync([apps[1]])
  desktop.drop = 'mark_read'
  await button(page, 'Mark all as read').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await button(page, 'Try again').click()
  await expect(badge(page)).toHaveText('1')
  await expect(page.getByText('Tasks', { exact: true })).toHaveCount(0)
  await expect(button(page, 'Find in All tricks')).toHaveCount(0)
  await expect(page.locator('article').getByText('Unavailable')).toBeVisible()
  const other = await browser.newPage()
  await desktop.open(other)
  await expect(badge(other)).toHaveText('1')
  await open(other)
  await button(other, 'Mark as read').click()
  await expect(badge(other)).toHaveCount(0)
  await desktop.refresh()
  await expect(badge(page)).toHaveCount(0)
  await other.close()
})

test('03.5 retried rule writes are idempotent', async ({ page, desktop }) => {
  await desktop.open()
  await open(page)
  await prefs(page)
  desktop.drop = 'set_rule'
  await page.getByRole('combobox', { name: 'Library changes' }).click()
  await page.getByRole('option', { name: 'Priority' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await button(page, 'Try again').click()
  await expect(page.getByRole('combobox', { name: 'Library changes' })).toHaveText('Priority')
  expect((await desktop.call('workspace')).rules).toHaveLength(1)
})

for (const theme of ['light', 'dark'])
  test('03 panels ' + theme, async ({ page, desktop }) => {
    await desktop.sync()
    await desktop.open(page, '?theme=' + theme)
    await open(page)
    await inspect(page, '03-empty')
    await desktop.rule('desktop', 'library', 'inbox')
    await desktop.rule('app:example.0', 'cards', 'priority')
    await desktop.call('request_open', { id: apps[0].id, request: 'test' })
    await desktop.call('card_result', { request: 'test', status: 'ready' })
    await desktop.sync(apps.slice(0, 6))
    await desktop.refresh()
    await expect(page.getByRole('article')).toHaveCount(2)
    await inspect(page, '03-inbox')
    await prefs(page)
    await page.getByRole('switch', { name: 'Show unread count' }).click()
    await inspect(page, '03-preferences')
    await button(page, 'Settings for Todo Lists').click()
    await inspect(page, '03-source')
  })

test('03 closing preferences during rotation restores focus without reopening', async ({ page, desktop }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await desktop.open()
  for (const width of [812, 1440]) {
    await page.setViewportSize({ width: 375, height: 812 })
    await open(page)
    await prefs(page)
    await button(page, 'Close').click()
    await page.setViewportSize({ width, height: 900 })
    await expect(page.locator('dialog[open], .inbox-panel')).toHaveCount(0)
    await expect(page.locator('[data-pana-scroll-lock]')).toHaveCount(0)
    await expect(button(page, 'Inbox')).toBeFocused()
    await expect(button(page, 'Inbox')).toHaveAttribute('aria-expanded', 'false')
  }
})
