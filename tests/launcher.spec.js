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
  await expect(favorites(page).getByRole('button', { name: /Ask Pana/ })).toHaveText([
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
  await expect(favorites(page).getByRole('button', { name: /Ask Pana/ })).toHaveCount(1)
})

test('01.2–3 partial search, keyboard selection and card acknowledgment', async ({ desktop, page }) => {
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
  const result = button(page, 'Ask Pana to open Design Showcase')
  await expect(result).toBeFocused()
  await result.press('Enter')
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
  await expect(menu(page, 'Ask Pana to open')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})
