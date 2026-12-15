import { test, expect, dir, manifest, button } from './trick.js'
import { readFileSync } from 'node:fs'

test('update keeps the installed ID, owner scope and executable hooks', async ({ desktop }) => {
  expect(manifest).toMatchObject({ id: dir, name: 'Pana Desktop', entrypoint: 'gui/index.html' })
  expect(readFileSync(dir + '/SKILL.md', 'utf8')).toContain(manifest.name)
  const { scope } = await desktop.call('workspace')
  await desktop.run('install.sh')
  expect((await desktop.call('workspace')).scope).toBe(scope)
  await desktop.run('uninstall.sh')
})

for (const id of [dir, dir + '.beta']) {
  test('owner loads a real, empty workspace at ' + id, async ({ desktop, page }) => {
    await desktop.open(page, '?theme=dark', id)
    await expect(button(page, 'Get my tricks')).toBeVisible()
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark')
    await page.evaluate(() => window.postMessage({ type: 'pana:theme', theme: 'light' }, '*'))
    await expect(page.locator('html')).toHaveCSS('color-scheme', 'light')
    await button(page, 'Get my tricks').click()
    await expect.poll(() => desktop.messages.length).toBe(1)
    await desktop.sync()
    await desktop.refresh()
    await expect(page.getByRole('heading', { name: 'All tricks' })).toBeVisible()
  })
}
