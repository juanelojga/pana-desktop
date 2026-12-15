import { test, expect, apps, button, menu, inspect, manifest } from './trick.js'

const drafts = async (desktop) => (await desktop.call('workspace')).drafts
const desks = async (desktop) => (await desktop.call('workspace')).desks
const field = (page) => page.getByLabel('Desk name', { exact: true })
const choice = (page, name) => page.getByRole('checkbox', { name, exact: true })
const heading = (page, name) => page.getByRole('heading', { name, exact: true, level: 1 })
const board = (page) => page.locator('.desk-board')

async function start(desktop, { request = crypto.randomUUID(), name = 'Cuenca', empty = false } = {}) {
  await desktop.sync()
  const { refs } = await desktop.supply(
    { kind: 'note', owner: 'example.1', path: 'Travel/Itinerary.md' },
    { kind: 'file', file: 'booking.pdf', name: 'Hotel booking.pdf', date: '2026-12-12' },
  )
  const { draft } = await desktop.call('request_rewind', { request })
  const items = empty ? [] : [...refs, 't:example.0', 't:example.3', 't:example.2', 't:missing']
  const response = await desktop.call('propose_desk', { request, name, items: JSON.stringify(items) })
  expect(response.draft).toBe(draft)
  return { draft, refs }
}

test('08.1–2 only an explicit chat request proposes a desk, cancel discards it', async ({
  desktop,
  page,
}) => {
  expect(Object.keys(manifest.links).sort()).toEqual(['desk', 'draft'])
  await desktop.sync()
  await desktop.seedDevice(page, { home: true })
  await desktop.open()
  expect(desktop.messages).toHaveLength(0)
  await button(page, 'Save from chat').click()
  await expect(page.getByText('Waiting for suggestions')).toBeVisible()
  await expect.poll(() => desktop.messages.length).toBe(1)
  const { msg, opts } = desktop.messages[0]
  expect(opts.showChat).toBe(true)
  expect(msg.length).toBeLessThanOrEqual(500)
  const request = msg.match(/[a-f0-9-]{36}/)[0]
  await desktop.call('propose_desk', { request, name: 'Trip', items: '["t:example.3"]' })
  await desktop.refresh()
  await button(page, 'Review Trip').click()
  await expect(field(page)).toHaveValue('Trip')
  await expect(choice(page, 'Routines')).toBeChecked()
  await field(page).fill(' ')
  await expect(button(page, 'Save desk')).toBeDisabled()
  await field(page).fill('Cuenca')
  await choice(page, 'Routines').press('Space')
  await expect(page.getByText('0 selected')).toBeVisible()
  await expect(button(page, 'Save desk')).toBeDisabled()
  await button(page, 'Cancel').click()
  await expect(heading(page, 'Desks')).toBeVisible()
  expect(await drafts(desktop)).toEqual([])
  expect(await desks(desktop)).toEqual([])
  expect(desktop.messages).toHaveLength(1)
})

test('08.1–2 declared link, empty, excluded and revoked candidates', async ({ desktop, page }) => {
  const { draft, refs } = await start(desktop)
  await desktop.open(page, '?draft=' + draft)
  await expect(field(page)).toHaveValue('Cuenca')
  await expect(choice(page, 'Unavailable')).toBeDisabled()
  await expect(choice(page, 'Unavailable')).not.toBeChecked()
  await expect(page.getByText('Not in your library')).toBeVisible()
  expect(await desks(desktop)).toEqual([])
  await field(page).fill('Cuenca weekend')
  await choice(page, 'Routines').uncheck()
  await desktop.supply({ ref: refs[0], available: false })
  await button(page, 'Save desk').click()
  await expect(page.getByText('Review the changes')).toBeVisible()
  await expect(page.getByText('Itinerary', { exact: true })).toHaveCount(0)
  expect(await desks(desktop)).toEqual([])
  await expect(choice(page, 'Routines')).not.toBeChecked()
  await button(page, 'Confirm changes').click()
  await expect(heading(page, 'Cuenca weekend')).toBeVisible()
  const [desk] = await desks(desktop)
  expect(desk.items.map((i) => i.ref)).toEqual([refs[1], 't:example.0', 't:example.2'])
  await button(page, 'Undo').click()
  await expect(button(page, 'Restore Cuenca weekend')).toBeVisible()
  const other = await start(desktop, { empty: true })
  await page.goto(new URL('?draft=' + other.draft, page.url()).href)
  await expect(page.getByText('No suggestions')).toBeVisible()
  await expect(button(page, 'Save desk')).toBeDisabled()
})

test('08.3 recompare shared membership, including a device gap, before saving', async ({
  desktop,
  page,
}) => {
  const { draft } = await start(desktop)
  const { desk, focus } = await desktop.edit({ kind: 'create', name: 'Cuenca', include: 't:example.0' })
  await desktop.seedDevice(page, { layouts: { [desk]: [null, focus, null] } })
  await desktop.open(page, '?draft=' + draft)
  await expect(page.getByText('4 to add · 1 already here')).toBeVisible()
  await desktop.edit({ kind: 'add', desk, rev: 1, ref: 't:example.2' })
  await desktop.refresh()
  await expect(page.getByText('Review the changes')).toBeVisible()
  await expect(page.getByText('3 to add · 2 already here')).toBeVisible()
  await button(page, 'Confirm changes').click()
  await expect(board(page).locator('[data-slot="1"]')).toContainText('Todo Lists')
  await expect(board(page).locator('[data-slot="2"]')).toBeEmpty()
  expect((await desks(desktop))[0].items).toHaveLength(5)
  await button(page, 'Undo').click()
  await expect(board(page).locator('.tile')).toHaveCount(2)
})

test('08.4 one save after double activation, network failure and lost acknowledgment', async ({
  desktop,
  page,
}) => {
  const { draft } = await start(desktop)
  await desktop.open(page, '?draft=' + draft)
  desktop.fail = 'edit_desks'
  await button(page, 'Save desk').dblclick()
  await expect(page.getByRole('alert')).toBeVisible()
  await expect(button(page, 'Save desk')).toBeDisabled()
  expect(await desks(desktop)).toHaveLength(0)
  expect(desktop.calls.filter((c) => c === 'edit_desks')).toHaveLength(1)
  desktop.fail = null
  desktop.drop = 'edit_desks'
  await button(page, 'Try again').click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.reload()
  await expect(heading(page, 'Cuenca')).toBeVisible()
  await expect(board(page).locator('.tile')).toHaveCount(5)
  expect(await desks(desktop)).toHaveLength(1)
  expect(await drafts(desktop)).toHaveLength(0)
  expect(desktop.messages).toHaveLength(0)
  const local = await page.evaluate(() => JSON.stringify(localStorage))
  expect(local).not.toMatch(/Cuenca|Itinerary|booking|ticket/i)
})

test('08.5 scoped cards, local positions, host Back and safe destination fallback', async ({
  desktop,
  page,
  browser,
}) => {
  const { draft } = await start(desktop)
  await desktop.open(page, '?draft=' + draft)
  await button(page, 'Save desk').click()
  await expect(heading(page, 'Cuenca')).toBeVisible()
  await button(page, 'Get desk card').click()
  await expect.poll(() => desktop.messages.length).toBe(1)
  const [desk] = await desks(desktop)
  const [request] = Object.keys((await desktop.call('workspace')).requests)
  const { target } = await desktop.call('resolve_request', { request })
  expect(target.desk).toBe(desk.id)
  expect(desktop.messages[0].msg).not.toMatch(/Cuenca|booking|Itinerary/)
  await desktop.call('card_result', { request, status: 'ready' })
  const other = await browser.newPage()
  await desktop.seedDevice(other, { home: false, layouts: { [desk.id]: [null, desk.items[2].id] } })
  await desktop.open(other, '?desk=' + target.desk)
  await expect(board(other).locator('[data-slot="1"]')).toContainText('Todo Lists')
  await expect(board(page).locator('[data-slot="0"]')).toContainText('Itinerary')
  await other.goBack()
  await expect(heading(other, 'Desks')).toBeVisible()
  await other.goForward()
  await expect(heading(other, 'Cuenca')).toBeVisible()
  await desktop.edit({ kind: 'finish', desk: desk.id, rev: desk.rev, confirmed: true })
  for (const query of [
    'desk=' + desk.id,
    'desk=missing',
    'desk=foreign&draft=' + draft,
    'draft=' + draft,
    'draft=foreign',
    'desk=&desk=other',
  ]) {
    await other.goto(new URL('?' + query, other.url()).href)
    await expect(heading(other, 'Desks')).toBeVisible()
    await expect(other.getByText(/This (desk|draft|link) is unavailable/)).toBeVisible()
    await expect(other.getByText('Itinerary')).toHaveCount(0)
  }
  desktop.env.TRICK_CALLER_ROLE = 'guest'
  await other.goto(new URL('?desk=' + desk.id, other.url()).href)
  await expect(other.getByRole('alert')).toContainText('Only the owner')
  await expect(other.locator('body')).not.toContainText('Cuenca')
  await other.close()
})

for (const theme of ['light', 'dark']) {
  test('08 review and reopen ' + theme, async ({ desktop, page }) => {
    const { draft } = await start(desktop)
    const { desk } = await desktop.edit({
      kind: 'create',
      name: 'Cuenca weekend',
      include: 't:example.0',
    })
    await desktop.open(page, '?draft=' + draft + '&theme=' + theme)
    await choice(page, 'Routines').uncheck()
    await inspect(page, '08-draft')
    await field(page).fill('Cuenca weekend')
    await expect(page.getByText('3 to add · 1 already here')).toBeVisible()
    await inspect(page, '08-compare')
    desktop.fail = 'edit_desks'
    await button(page, 'Save changes').click()
    await expect(page.getByRole('alert')).toBeVisible()
    await inspect(page, '08-retry', undefined, '[role=alert]')
    desktop.fail = null
    await button(page, 'Try again').click()
    await expect(board(page)).toContainText('Hotel booking.pdf')
    await inspect(page, '08-success')
    await page.goto(new URL('?desk=' + desk + '&theme=' + theme, page.url()).href)
    await expect(board(page)).toContainText('Itinerary')
    await inspect(page, '08-reopen')
  })
}

test('08.2 mobile review stays above favorites, returns to the same chat and honors external cancel', async ({
  page,
  desktop,
}) => {
  const { draft } = await start(desktop)
  await desktop.seedDevice(page, { pins: apps.map((a) => a.id) })
  await page.setViewportSize({ width: 375, height: 812 })
  await desktop.open()
  await page.route('https://desktop.test/host', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!doctype html>
 <style>body{margin:0}iframe{width:100vw;height:100dvh;border:none}</style>
 <script>addEventListener('message', e=>{
   if(e.source===document.querySelector('iframe').contentWindow && e.data.type==='mano-trick-show-chat'){
     document.querySelector('iframe').hidden=true
     document.querySelector('main').hidden=false
   }
 })</script>
 <main hidden>Original conversation<input aria-label="Message" value="Keep my draft"></main>
 <iframe title="Desktop" src="/tricks/${manifest.id}/?draft=${draft}"></iframe>`,
    }),
  )
  await page.goto('https://desktop.test/host')
  const frame = page.frameLocator('iframe')
  await expect(heading(frame, 'Save as a desk')).toBeVisible()
  const save = button(frame, 'Save desk')
  for (const [width, height] of [
    [375, 812],
    [1024, 768],
    [768, 1024],
    [1440, 900],
    [375, 812],
  ]) {
    await page.setViewportSize({ width, height })
    await expect(save).toBeInViewport({ ratio: 1 })
    if (width <= 1024) {
      const dock = frame.locator('.dock')
      await expect(dock).toBeVisible()
      await expect
        .poll(async () => {
          const area = await save.boundingBox()
          return area.y + area.height <= (await dock.boundingBox()).y
        })
        .toBe(true)
    }
  }
  await button(frame, 'Back to chat').click()
  await expect(page.getByLabel('Message')).toHaveValue('Keep my draft')
  expect(desktop.messages).toEqual([])
  expect(await drafts(desktop)).toHaveLength(1)
  await desktop.call('discard_draft', { draft })
  await page.locator('iframe').evaluate((iframe) => {
    iframe.hidden = false
    iframe.contentWindow.postMessage(
      {
        type: 'mano-trick-data-changed',
        trick_id: iframe.contentWindow.location.pathname.split('/')[2],
      },
      '*',
    )
  })
  await expect(heading(frame, 'Desks')).toBeVisible()
  await expect(frame.getByText('This draft is unavailable.')).toBeVisible()
  expect(await desks(desktop)).toEqual([])
})

test('08.4 changing a selection after a failed save never replays the earlier selection', async ({
  page,
  desktop,
}) => {
  const { draft } = await start(desktop)
  await desktop.open(page, '?draft=' + draft)
  desktop.fail = 'edit_desks'
  await button(page, 'Save desk').click()
  await expect(button(page, 'Try again')).toBeVisible()
  await choice(page, 'Hotel booking.pdf').uncheck()
  await expect(button(page, 'Try again')).toHaveCount(0)
  desktop.fail = null
  await button(page, 'Save desk').click()
  await expect(heading(page, 'Cuenca')).toBeVisible()
  const [desk] = await desks(desktop)
  expect(desk.items.map((i) => i.ref).filter((r) => r.startsWith('f:'))).toEqual([])
})

test('08.2 entering a name immediately after opening review keeps the field focused', async ({
  desktop,
  page,
}) => {
  await start(desktop)
  await desktop.seedDevice(page, { home: true })
  await desktop.open()
  // Move focus in the same frame as navigation, before deferred focus restoration.
  await button(page, 'Review Cuenca').evaluate((opener) => {
    opener.click()
    const name = document.getElementById('review-name')
    name.focus()
    name.select()
    return new Promise((resolve) => requestAnimationFrame(() => resolve()))
  })
  await expect(field(page)).toBeFocused()
  await page.keyboard.type(' ')
  await expect(field(page)).toHaveValue(' ')
  await expect(button(page, 'Save desk')).toBeDisabled()
  await page.keyboard.type('Studio')
  await expect(button(page, 'Save desk')).toBeEnabled()
})
