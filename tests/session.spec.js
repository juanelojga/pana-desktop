import { test, expect, button, dir } from './trick.js'

test('restarting Desktop leaves one session responding to host updates', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.open()
  await expect(button(page, 'Open Notepad')).toBeVisible()
  await page.evaluate(async (id) => {
    const entry = performance
      .getEntriesByType('resource')
      .find((r) => r.name.includes('/assets/main-'))
    const { start } = await import(entry.name)
    const { Trick } = await import('/sdk/trick.v3.js')
    start(Trick({ id }))
  }, dir)
  await expect(button(page, 'Open Notepad')).toBeVisible()
  await desktop.sync([{ id: 'example.new', name: 'New app', icon: 'file-01' }])
  const before = desktop.calls.length
  await desktop.refresh()
  await expect(button(page, 'Open New app')).toBeVisible()
  expect(desktop.calls.slice(before)).toEqual(['workspace'])
})

test('a pending card offers a retry after a minute without sending another message', async ({
  desktop,
  page,
}) => {
  await page.clock.install()
  await desktop.sync()
  await desktop.open()
  await button(page, 'Open Notepad').click()
  await button(page, 'Ask Pana in chat').click()
  await expect(page.getByText('Waiting for Pana', { exact: true })).toBeVisible()
  await page.clock.fastForward(61000)
  await expect(page.getByText('Still waiting for Pana')).toBeVisible()
  await expect(button(page, 'Try again')).toBeVisible()
  expect(desktop.messages).toHaveLength(1)
})

test('a delayed workspace response cannot replace a newer library or its search', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.open()
  await page.getByRole('searchbox').fill('Note')
  const stale = await desktop.call('workspace')
  const delayed = Promise.withResolvers()
  await page.route('**/_api/queries/workspace', (route) => delayed.resolve(route), { times: 1 })
  await desktop.refresh()
  const first = await delayed.promise
  await desktop.sync([{ id: 'example.new', name: 'Notes Pro', icon: 'file-01' }])
  await desktop.refresh()
  await expect(button(page, 'Open Notes Pro')).toBeVisible()
  const finished = page.waitForEvent('requestfinished', (request) => request === first.request())
  await first.fulfill({ json: stale })
  await finished
  await page.evaluate(
    () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
  )
  await expect(page.getByRole('searchbox')).toHaveValue('Note')
  await expect(button(page, 'Open Notes Pro')).toBeVisible()
  await expect(button(page, 'Open Notepad')).toHaveCount(0)
})
