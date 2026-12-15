import {
  test,
  expect,
  button,
  menu,
  apps,
  probes,
  inspect,
  capture,
  pin,
  expectMenuAt,
} from './trick.js'
const favorites = (page) => page.getByRole('navigation', { name: 'Favorites' })

test('01.1 pins are independent of the library, persistent and local', async ({
  page,
  browser,
  desktop,
}) => {
  await desktop.sync()
  await desktop.open()
  await pin(page, 'Notepad')
  await pin(page, 'Todo Lists')
  await button(page, 'Edit').click()
  await button(page, 'Move Todo Lists up').press('Enter')
  await page.reload()
  await expect(favorites(page).getByRole('button', { name: /^Open / })).toHaveText([
    'Todo Lists',
    'Notepad',
  ])
  await expect((await desktop.call('workspace')).library).toEqual(apps)
  const other = await browser.newPage()
  await desktop.open(other)
  await expect(favorites(other).getByText('No favorites yet')).toBeVisible()
  await other.close()
  await button(page, 'Manage Notepad').click()
  await menu(page, 'Unpin').click()
  await expect(favorites(page).getByRole('button', { name: /^Open / })).toHaveCount(1)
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
  await button(favorites(page), 'Open Notepad').press('Space')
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
  await expect(favorites(page).getByText('No favorites yet')).toBeVisible()
  await button(page, 'Try again').click()
  await expect(favorites(page).getByText('Notepad')).toBeVisible()
  await desktop.sync([apps[0]])
  await desktop.refresh()
  await expect(favorites(page).getByRole('button', { name: 'Unavailable', exact: true })).toBeDisabled()
  await expect(page.getByText('Notepad')).toHaveCount(0)
  desktop.env.TRICK_APP_SUPPORT = desktop.env.HOME + '/second-account'
  await desktop.sync()
  await page.evaluate(() => window.postMessage({ type: 'mano-auth-changed' }, '*'))
  await expect(favorites(page).getByText('No favorites yet')).toBeVisible()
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
    await button(page, 'Move Notepad up').focus()
    await inspect(page, '01-edit')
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
