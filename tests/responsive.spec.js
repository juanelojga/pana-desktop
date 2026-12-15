import { test, expect, button, menu, apps, probes, capture, inspect, pin } from './trick.js'

test.use({ hasTouch: true, viewport: { width: 375, height: 812 } })

const dock = (page) => page.getByRole('navigation', { name: 'Favorites' })
const more = (page) => dock(page).getByRole('button', { name: /More/ })
const sheet = (page) => page.getByRole('dialog', { name: 'Favorites' })
async function gesture(target, action) {
  const init = {
    pointerType: 'touch',
    pointerId: 17,
    clientX: 104,
    clientY: 268,
    button: 0,
    isPrimary: true,
  }
  await target.dispatchEvent('pointerdown', init)
  if (action === 'cancel') await target.dispatchEvent('pointercancel', init)
  if (action === 'scroll') await target.dispatchEvent('pointermove', { ...init, clientY: 300 })
  await expect.poll(() => target.evaluate((el) => el.dataset.holding || '')).toBe('')
  await target.dispatchEvent('pointerup', init)
  await target.dispatchEvent('click', { detail: 1 })
}

test('02.1 hold, scroll, cancel and tap are distinct', async ({ page, desktop }) => {
  await desktop.sync()
  await desktop.open()
  const target = button(page, 'Ask Pana to open Routines')
  await gesture(target, 'scroll')
  await gesture(target, 'cancel')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await gesture(target, 'hold')
  await menu(page, 'Pin to favorites').tap()
  await expect(dock(page).getByText('Routines')).toBeVisible()
  expect(desktop.calls).not.toContain('request_open')
  await button(dock(page), 'Ask Pana to open Routines').tap()
  await expect.poll(() => desktop.messages.length).toBe(1)
  expect(desktop.calls.filter((x) => x === 'request_open')).toHaveLength(1)
})

for (const theme of ['light', 'dark'])
  test.describe(theme, () => {
    test('02.2–3 all favorites survive More, keyboard moves, rotation and a canceled edit', async ({
      page,
      desktop,
    }) => {
      await desktop.sync()
      await desktop.open(page, '?theme=' + theme)
      await expect(more(page)).toHaveCount(0)
      for (const app of apps.slice(0, 4)) await pin(page, app.name)
      await expect(more(page)).toBeHidden()
      await pin(page, apps[4].name)
      await expect(more(page)).toBeVisible()
      await more(page).focus()
      await page.locator('.pana-overflow-list').evaluate((el) => el._panaOverflow.layout())
      await expect(more(page)).toBeFocused()
      await more(page).press('Enter')
      await expect(button(sheet(page), 'Unpin Design Showcase')).toBeVisible()
      await button(sheet(page), 'Move Routines up').press('Space')
      await expect(sheet(page).locator('.app-label')).toHaveText([
        'Todo Lists',
        'Notepad',
        'Routines',
        'Whiteboard',
        'Design Showcase',
      ])
      await page.keyboard.press('Escape')
      await expect(more(page)).toBeFocused()
      const search = page.getByRole('searchbox')
      await search.fill('todo')
      await page.evaluate(() => {
        window.writes = 0
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function (...args) {
          window.writes++
          return set.apply(this, args)
        }
      })
      await more(page).tap()
      await inspect(page, '02-rotate', [
        [812, 375],
        [1024, 768],
        [768, 1024],
        [1440, 900],
        [375, 812],
      ])
      await expect(sheet(page)).toBeVisible()
      await button(sheet(page), 'Close').press('Enter')
      await expect(sheet(page)).not.toBeVisible()
      await expect(search).toHaveValue('todo')
      expect(await page.evaluate(() => window.writes)).toBe(0)
      await more(page).press('Enter')
      await button(sheet(page), 'Unpin Design Showcase').tap()
      await page.keyboard.press('Escape')
      await expect(more(page)).toBeHidden()
      await expect(button(dock(page), 'Manage favorites')).toBeFocused()
    })

    test('02.4 phone list survives narrow keyboard space, long labels and failed edits', async ({
      page,
      desktop,
    }) => {
      const name = 'Informes de gestión ' + 'Übersicht'.repeat(11)
      await desktop.sync([...apps, { id: 'example.long', name }])
      await desktop.open(page, '?theme=' + theme)
      await button(page, 'Edit').tap()
      await page.locator('.tile').last().getByRole('button', { name: 'Pin', exact: true }).tap()
      await button(page, 'Done').tap()
      await page.getByRole('searchbox').fill('gestión')
      await inspect(page, '02-zoom', [
        [320, 390],
        [280, 410],
        [720, 450],
      ])
      await button(dock(page), 'Manage favorites').tap()
      await page.evaluate(() => {
        const set = Storage.prototype.setItem
        Storage.prototype.setItem = function () {
          Storage.prototype.setItem = set
          throw Error()
        }
      })
      await button(sheet(page), 'Unpin ' + name).tap()
      await expect(sheet(page).getByRole('alert')).toBeVisible()
      await expect(button(sheet(page), 'Unpin ' + name)).toBeVisible()
      await button(sheet(page), 'Try again').tap()
      await expect(sheet(page).getByText('No favorites yet')).toBeVisible()
    })

    test('02 responsive controls ' + theme, async ({ page, desktop }) => {
      await desktop.sync()
      await desktop.seedDevice(page, { pins: apps.map((a) => a.id) })
      await desktop.open(page, '?theme=' + theme)
      await expect(more(page)).toBeVisible()
      await inspect(page, '02-favorites')
      await button(dock(page), 'Manage favorites').press('Shift+Tab')
      await expect(more(page)).toBeFocused()
      await capture(page, '02-more')
      await more(page).press('Enter')
      await expect(sheet(page)).toBeVisible()
      await inspect(page, '02-sheet')
      await page.keyboard.press('Escape')
      await expect(sheet(page)).toBeHidden()
      for (const [width, height] of probes) {
        await page.setViewportSize({ width, height })
        const first = page.locator('.tile .launch').first()
        await gesture(first, 'hold')
        await expect(menu(page, 'Unpin')).toBeVisible()
        await capture(page, '02-hold')
        await page.keyboard.press('Escape')
        await expect(first).toBeFocused()
      }
    })
  })

test('02.3 an open menu stays attached to its trigger across rotation and scroll', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.seedDevice(page, { pins: apps.map((a) => a.id) })
  await desktop.open(page, '?theme=dark')
  const trigger = button(page.locator('.library'), 'Manage Notepad')
  await trigger.press('Enter')
  await expect(menu(page, 'Ask Pana to open')).toBeFocused()
  for (const [width, height] of [...probes, [320, 390]]) {
    await page.setViewportSize({ width, height })
    await expect
      .poll(async () =>
        trigger.evaluate((el) => {
          const rect = el.getBoundingClientRect()
          const popup = document.querySelector('.pana-menu-layer[data-open]')?.getBoundingClientRect()
          return (
            popup &&
            popup.right <= innerWidth &&
            popup.left >= 0 &&
            popup.bottom <= innerHeight &&
            popup.top >= 0 &&
            popup.left < rect.right &&
            popup.right > rect.left &&
            Math.min(Math.abs(popup.top - rect.bottom), Math.abs(popup.bottom - rect.top)) < 10
          )
        }),
      )
      .toBe(true)
    await expect(menu(page, 'Ask Pana to open')).toBeFocused()
  }
  await page.evaluate(() => window.scrollBy(0, 45))
  await expect
    .poll(async () =>
      trigger.evaluate((el) => {
        const popup = document.querySelector('.pana-menu-layer[data-open]')?.getBoundingClientRect()
        const t = el.getBoundingClientRect()
        return popup && Math.min(Math.abs(popup.top - t.bottom), Math.abs(popup.bottom - t.top)) < 10
      }),
    )
    .toBe(true)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
})
