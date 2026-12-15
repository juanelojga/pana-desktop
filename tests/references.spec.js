import { test, expect, apps, button, menu, inspect } from './trick.js'

const note = {
  kind: 'note',
  owner: 'example.1',
  path: 'Travel/Itinerary.md',
  approved: true,
  sensitive: false,
  excerpt: 'Friday · Visit the flower market at ten.',
}
const file = { kind: 'file', file: 'sample-1.pdf', name: 'Hotel booking.pdf', date: '2026-12-12' }
const newer = { ...note, path: 'Plans/Itinerary.md' }
const board = (page) => page.locator('.desk-board')
const dialog = (page) => page.getByRole('dialog')
const manage = async (page, name, action) => {
  await button(board(page), 'Manage ' + name).click()
  await menu(page, action).click()
}
async function setup(desktop, page, items = [note, file]) {
  await desktop.serveMedia()
  await desktop.sync()
  const { desk } = await desktop.edit({ kind: 'create', name: 'Cuenca', subtitle: '18 – 20 December' })
  const { refs } = await desktop.supply(...items)
  for (const [i, ref] of refs.entries()) await desktop.edit({ kind: 'add', desk, rev: i + 1, ref })
  await desktop.seedDevice(page, { home: true, last: desk, pins: ['example.1', 'example.2'] })
  return { desk, refs }
}
test('06.1 picker, exact path, fresh media per download and two devices', async ({
  page,
  browser,
  desktop,
}) => {
  await setup(desktop, page, [])
  await desktop.open()
  await button(page, 'Add').click()
  await button(dialog(page), 'Notes and files').click()
  await expect(page.getByText('No references yet')).toBeVisible()
  expect(desktop.messages).toHaveLength(0)
  await button(page, 'Ask Pana for notes and files').click()
  await expect.poll(() => desktop.messages.length).toBe(1)
  await desktop.supply(note, file)
  await desktop.refresh()
  await expect(page.getByText('Waiting for Pana')).toHaveCount(0)
  for (const name of ['Itinerary', file.name]) {
    await button(page, 'Add').click()
    await button(dialog(page), 'Notes and files').click()
    await button(dialog(page), 'Add ' + name).click()
    await expect(dialog(page)).toHaveCount(0)
  }
  const second = await browser.newPage()
  await desktop.open(second)
  await button(second.getByRole('navigation', { name: 'Desktop views' }), 'Desks').click()
  await button(second, 'Open Cuenca').click()
  await expect(board(second)).toContainText(note.path)
  await expect(board(second)).toContainText(file.name)
  await second.close()
  for (let i = 0; i < 2; i++) {
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      button(page, 'Download ' + file.name).click(),
    ])
    expect(await download.failure()).toBeNull()
    await download.delete()
  }
  expect(new Set(desktop.mediaChecks).size).toBe(2)
  expect(await page.evaluate(() => Object.values(localStorage).join(''))).not.toMatch(
    /ticket|booking|Travel|market/,
  )
  expect(JSON.stringify(await desktop.call('workspace'))).not.toMatch(/ticket=|synthetic document/)
  await expect(page.locator('a[href*="/api/media/"]')).toHaveCount(0)
})
test('06.2 snapshots require consent and disappear on revocation or loss of access', async ({
  page,
  desktop,
}) => {
  const { refs } = await setup(desktop, page, [
    note,
    { ...note, path: 'Private/Record', sensitive: true },
  ])
  await desktop.open()
  await expect(board(page)).toContainText(note.path)
  await expect(page.getByText(note.excerpt)).toHaveCount(0)
  await button(board(page), 'Manage Record').click()
  await expect(menu(page, 'Show snapshot')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await manage(page, 'Itinerary', 'Show snapshot')
  await expect(board(page)).toContainText('Snapshot')
  await expect(board(page)).toContainText(note.excerpt)
  await desktop.supply({ ref: refs[0], available: false })
  await desktop.refresh()
  await expect(board(page)).toContainText('Note unavailable')
  await expect(board(page)).not.toContainText('Itinerary')
  await expect(board(page)).not.toContainText(note.excerpt)
  await page.reload()
  await expect(board(page)).toContainText('Note unavailable')
  desktop.env.TRICK_CALLER_ROLE = 'guest'
  await desktop.refresh()
  await expect(page.getByRole('alert')).toContainText('Only the owner')
  await expect(page.getByText('Record')).toHaveCount(0)
})
test('06.3 expired and denied media, cancel and retry relink in place', async ({ page, desktop }) => {
  const { refs } = await setup(desktop, page)
  const old = (await desktop.call('workspace')).desks[0].items[0].id
  await desktop.open()
  desktop.media = 404
  await button(page, 'Download ' + file.name).click()
  await expect(board(page)).toContainText('File unavailable')
  await expect(board(page)).not.toContainText(file.name)
  await desktop.supply({ ref: refs[0], available: false }, newer, {
    ...file,
    file: 'new.pdf',
    name: 'Booking.pdf',
  })
  await desktop.refresh()
  const slot = board(page).locator('[data-slot="0"]')
  await button(slot, 'Relink').click()
  await button(dialog(page), 'Cancel').click()
  await expect(slot).toContainText('Note unavailable')
  await button(slot, 'Relink').click()
  desktop.fail = 'edit_desks'
  await button(dialog(page), 'Relink to Itinerary').click()
  await expect(dialog(page).getByRole('alert')).toBeVisible()
  expect((await desktop.call('workspace')).desks[0].items[0].ref).toBe(refs[0])
  desktop.fail = null
  await button(dialog(page), 'Try again').click()
  await expect(slot).toContainText(newer.path)
  expect((await desktop.call('workspace')).desks[0].items[0].id).toBe(old)
  await button(board(page), 'Relink').click()
  await button(dialog(page), 'Relink to Booking.pdf').click()
  desktop.media = 403
  await button(page, 'Download Booking.pdf').click()
  await expect(board(page)).toContainText('File unavailable')
  await expect(page.getByText('File access was denied.')).toBeVisible()
})
test('06.4–5 request only on activation, retry, stale access and no unsupported Continue', async ({
  page,
  desktop,
}) => {
  const { desk, refs } = await setup(desktop, page)
  await desktop.edit({ kind: 'add', desk, rev: 3, ref: 't:example.2' })
  await desktop.open()
  await expect(board(page)).toBeVisible()
  await expect(page.getByText('Continue')).toHaveCount(0)
  expect(desktop.messages).toHaveLength(0)
  const origin = button(page, 'Ask Pana to open Itinerary')
  await origin.press('Enter')
  await expect(page.getByText('Waiting for Pana')).toBeVisible()
  const request = Object.keys((await desktop.call('workspace')).requests)[0]
  expect((await desktop.call('resolve_request', { request })).target.path).toBe(note.path)
  expect(desktop.messages[0].msg).not.toContain('Itinerary')
  await desktop.call('card_result', { request, status: 'failed' })
  await desktop.refresh()
  await button(page, 'Try again').click()
  await expect.poll(() => desktop.messages.length).toBe(2)
  const retry = Object.keys((await desktop.call('workspace')).requests).find((i) => i !== request)
  await desktop.call('card_result', { request: retry, status: 'ready' })
  await desktop.refresh()
  await expect(page.getByText('Your card is in chat')).toBeVisible()
  await button(page, 'Dismiss').click()
  await expect(origin).toBeFocused()
  await desktop.supply({ ref: refs[0], available: false })
  await origin.click()
  await expect(board(page)).toContainText('Note unavailable')
  expect(desktop.messages).toHaveLength(2)
})
for (const theme of ['light', 'dark'])
  test('06 reference states ' + theme, async ({ page, desktop }) => {
    const { desk, refs } = await setup(desktop, page)
    await desktop.edit({ kind: 'add', desk, rev: 3, ref: 't:example.0' })
    await desktop.open(page, '?theme=' + theme)
    await expect(board(page)).toContainText(note.path)
    await inspect(page, '06-hidden')
    await manage(page, 'Itinerary', 'Show snapshot')
    await inspect(page, '06-references')
    await button(page, 'Ask Pana to open Itinerary').click()
    await expect(page.getByText('Waiting for Pana')).toBeVisible()
    await inspect(page, '06-pending')
    await desktop.supply(
      { ref: refs[1], available: false },
      { ...file, file: 'booking-2.pdf', name: 'New booking.pdf' },
    )
    await desktop.refresh()
    await expect(board(page)).toContainText('File unavailable')
    await inspect(page, '06-missing')
    await button(board(page), 'Relink').click()
    await inspect(page, '06-relink')
  })
