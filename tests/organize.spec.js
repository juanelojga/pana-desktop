import { test, expect, apps, button, menu, inspect, capture } from './trick.js'

const board = (page) => page.locator('.desk-board')
const modal = (page) => page.getByRole('dialog')
const cell = (page, i) => board(page).locator('[data-slot="' + i + '"]')
async function action(page, name, label) {
  await button(board(page), 'Manage ' + name).click()
  await menu(page, label).click()
}
async function setup(desktop, page) {
  await desktop.sync()
  const { refs } = await desktop.supply(
    { kind: 'note', owner: 'example.1', path: 'Studio/Launch ideas' },
    { kind: 'file', file: 'brief.pdf', name: 'Design brief.pdf', date: '2026-12-16' },
  )
  const { desk } = await desktop.edit({
    kind: 'create',
    name: 'Studio',
    cover: 'studio',
    subtitle: 'Design and development',
  })
  const trip = await desktop.edit({ kind: 'create', name: 'Cuenca', include: 't:example.0' })
  const ids = []
  for (const [i, ref] of ['t:example.2', refs[0], refs[1], 't:example.0', 't:example.5'].entries()) {
    ids.push((await desktop.edit({ kind: 'add', desk, rev: i + 1, ref })).focus)
  }
  await desktop.seedDevice(page, {
    home: true,
    last: desk,
    layouts: { [desk]: ids },
    pins: ['example.0'],
  })
  return { desk, trip: trip.desk, ids, refs }
}
async function select(page, name) {
  await page.getByRole('checkbox', { name: 'Select ' + name, exact: true }).check()
}
async function group(page) {
  await button(page, 'Group').click()
  await modal(page).getByLabel('Stack name').fill('Design')
  await button(modal(page), 'Create stack').click()
  await expect(button(page, 'Open stack Design')).toBeVisible()
}
test('07.1 keyboard layout, local gaps, canceled swap and drag', async ({ desktop, page }) => {
  const { desk, ids } = await setup(desktop, page)
  await desktop.open()
  await button(page, 'Arrange').click()
  await button(page, 'Position Whiteboard').press('Enter')
  await button(modal(page), 'Slot 2').click()
  await expect(page.getByText('Swap positions?')).toBeVisible()
  await button(modal(page), 'Cancel').click()
  await expect(cell(page, 0)).toContainText('Whiteboard')
  await button(page, 'Position Whiteboard').click()
  await button(modal(page), 'Slot 6').press('Enter')
  await expect(cell(page, 5)).toContainText('Whiteboard')
  const grip = cell(page, 5).locator('.grip')
  await grip.dragTo(cell(page, 0))
  await expect(cell(page, 0)).toContainText('Whiteboard')
  await button(page, 'Done').click()
  await expect(cell(page, 5)).toBeEmpty()
  const fromServer = (await desktop.call('workspace')).desks.find((d) => d.id === desk)
  expect(fromServer.rev).toBe(6)
  expect(fromServer.items.map((i) => i.id)).toEqual(ids)
  await page.reload()
  await expect(cell(page, 5)).toBeEmpty()
})
test('07.1–3 transfer fails atomically, retry, undo and conflict review', async ({ desktop, page }) => {
  const { desk, trip } = await setup(desktop, page)
  await desktop.open()
  await action(page, 'Whiteboard', 'Move to desk')
  desktop.fail = 'edit_desks'
  await button(modal(page), 'Move to Cuenca').click()
  await expect(page.getByRole('alert')).toBeVisible()
  expect((await desktop.call('workspace')).desks.map((d) => d.items.length)).toEqual([5, 1])
  desktop.fail = null
  await button(modal(page), 'Try again').click()
  await expect(board(page).getByRole('heading', { name: 'Cuenca' })).toBeVisible()
  await desktop.edit({ kind: 'rename', desk: trip, rev: 2, name: 'City' })
  await button(page, 'Undo').click()
  await expect(cell(page, 0)).toContainText('Whiteboard')
  expect((await desktop.call('workspace')).desks[1].name).toBe('City')
  await action(page, 'Whiteboard', 'Move to desk')
  await button(modal(page), 'Move to City').click()
  await expect(board(page)).toContainText('City')
  await desktop.edit({ kind: 'add', desk, rev: 9, ref: 't:example.2' })
  await button(page, 'Undo').click()
  await expect(modal(page)).toContainText('Cannot undo')
  expect((await desktop.call('workspace')).desks.map((d) => d.items.length)).toEqual([5, 2])
})
test('07.2 mixed grouping, expansion, preview, cancel and ungroup', async ({
  page,
  desktop,
  browser,
}) => {
  await setup(desktop, page)
  await desktop.open()
  const other = await browser.newPage()
  await desktop.open(other)
  await button(other.getByRole('navigation', { name: 'Desktop views' }), 'Desks').click()
  await button(other, 'Open Studio').click()
  await button(page, 'Arrange').click()
  for (const name of ['Launch ideas', 'Whiteboard', 'Design brief.pdf']) await select(page, name)
  await group(page)
  await expect(cell(page, 1)).toContainText('Design')
  await expect(cell(page, 3)).toContainText('Todo Lists')
  await desktop.refresh(other)
  await expect(button(other, 'Open stack Design')).toBeVisible()
  await other.close()
  await button(page, 'Open stack Design').click()
  await expect(page.getByRole('region', { name: 'Design stack' }).locator('.tile')).toHaveCount(3)
  await action(page, 'Design', 'Ungroup')
  await expect(modal(page)).toContainText('Slot 2')
  await button(modal(page), 'Cancel').click()
  await expect(cell(page, 1)).toContainText('Design')
  await action(page, 'Design', 'Ungroup')
  await button(modal(page), 'Ungroup').click()
  await expect(cell(page, 1)).toContainText('Launch ideas')
  await expect(cell(page, 3)).toContainText('Todo Lists')
  await expect(board(page).locator('.tile')).toHaveCount(5)
  await button(page, 'Undo').click()
  await expect(cell(page, 1)).toContainText('Design')
})
test('07.4–5 unplaced, finish, recheck and restore on another device', async ({
  page,
  browser,
  desktop,
}) => {
  const { desk, refs } = await setup(desktop, page)
  await desktop.open()
  const second = await browser.newPage()
  await desktop.seedDevice(second, { last: desk, home: true })
  await desktop.open(second)
  await expect(board(second)).toContainText('Launch ideas')
  await button(page, 'Desk options').click()
  await menu(page, 'Finish desk').click()
  await button(page.getByRole('alertdialog'), 'Cancel').click()
  await expect(board(page)).toBeVisible()
  await button(page, 'Desk options').click()
  await menu(page, 'Finish desk').click()
  await button(page.getByRole('alertdialog'), 'Finish desk').click()
  await expect(button(page, 'Restore Studio')).toBeVisible()
  await desktop.refresh(second)
  await expect(board(second)).toHaveCount(0)
  await expect(second.getByText('Launch ideas')).toHaveCount(0)
  await desktop.supply({ ref: refs[0], available: false })
  await button(second, 'Restore Studio').click()
  await expect(board(second)).toContainText('Note unavailable')
  await desktop.refresh()
  await button(page, 'Open Studio').click()
  await expect(cell(page, 1)).toContainText('Note unavailable')
  await desktop.sync([...apps, { id: 'extra', name: 'New install', icon: 'grid-view' }])
  await desktop.refresh()
  await expect(board(page)).not.toContainText('New install')
  await button(page.getByRole('navigation', { name: 'Desktop views' }), 'All tricks').click()
  await button(page, 'Unplaced').click()
  await expect(page.locator('.library')).toContainText('New install')
  await expect(page.locator('.library')).not.toContainText('Todo Lists')
  await second.close()
})
for (const theme of ['light', 'dark'])
  test('07 screens ' + theme, async ({ page, desktop }) => {
    await setup(desktop, page)
    await desktop.open(page, '?theme=' + theme)
    await button(page, 'Arrange').click()
    await select(page, 'Whiteboard')
    await select(page, 'Backstage')
    await inspect(page, '07-selected')
    await group(page)
    await inspect(page, '07-undo')
    await button(page, 'Open stack Design').click()
    await inspect(page, '07-expanded', undefined, '.stack-content')
    await action(page, 'Design', 'Ungroup')
    await inspect(page, '07-preview')
    await button(modal(page), 'Cancel').click()
    await button(page, 'Desk options').click()
    await menu(page, 'Finish desk').click()
    await inspect(page, '07-finish')
    await button(page.getByRole('alertdialog'), 'Finish desk').click()
    await button(page, 'Restore Studio').click()
    await expect(cell(page, 4)).toBeEmpty()
    await inspect(page, '07-restored')
  })
