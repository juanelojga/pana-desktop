import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'

const catalog = JSON.parse(readFileSync('public/catalog.json', 'utf8'))

test('the starter uses interactive Pana controls and keyboard search', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Create' }).click()
  await expect(page.getByRole('status')).toHaveText(/Item created/)
  const toggle = page.getByRole('switch')
  await toggle.click()
  await expect(toggle).not.toBeChecked()
  await page.getByRole('slider').press('ArrowRight')
  await expect(page.getByRole('slider')).toHaveAttribute('aria-valuenow', '66')
  await page.getByRole('radio', { name: 'Week' }).press('ArrowRight')
  await expect(page.getByRole('radio', { name: 'Month' })).toBeChecked()
  await page.keyboard.press('Control+k')
  await page.getByRole('combobox').fill('text input')
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#component\/textinput$/)
  await expect(page.locator('main h1')).toHaveText('Text input')
})

test('filtering, live previews, theme persistence, copy and documentation', async ({
  page,
  context,
  browserName,
}) => {
  if (browserName === 'chromium') {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  } else {
    // These engines cannot grant clipboard-read in Playwright. Observe what
    // Copy writes without accessing the machine's clipboard.
    await page.addInitScript(() => {
      let value = ''
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          writeText: async (text) => { value = text },
          readText: async () => value,
        },
      })
    })
  }
  await page.goto('/#components')
  const list = page.locator('main [data-filter]:visible')
  await expect(list).toHaveCount(56)
  await page.getByRole('searchbox').fill('zzzz')
  await expect(page.getByText('No matches')).toBeVisible()
  await page.getByRole('searchbox').fill('switch')
  await page.locator('main a[href="#component/switch"]').click()
  const example = page.frameLocator('iframe').getByRole('switch').first()
  await expect(example).toBeVisible()
  await page.getByRole('radio', { name: 'Dark' }).click()
  await expect(page.frameLocator('iframe').locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('radio', { name: 'Markup' }).click()
  await page.getByRole('button', { name: 'Copy' }).first().click()
  await expect.poll(() => page.evaluate(() => navigator.clipboard.readText())).toContain('pana-switch')
  await page.getByRole('radio', { name: 'Spec' }).click()
  await expect(page.locator('#spec')).toContainText('Description')
  await page.reload()
  await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked()
  await page.locator('#sidebar a[href="#foundation/tokens"]').click()
  await expect(page.locator('[data-token]')).toHaveCount(175)
  await page.locator('[data-token="--pana-color-background-body"]').click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe('var(--pana-color-background-body)')
})

test('narrow navigation and icon search', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 810 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Toggle navigation' }).click()
  await page.getByRole('link', { name: 'Icons', exact: true }).filter({ visible: true }).last().click()
  await expect(page.locator('#mobile-menu')).not.toBeVisible()
  await page.getByRole('searchbox').fill('moon')
  await expect(page.locator('.glyph:visible')).toHaveCount(1)
  await expect(page.locator('main')).toHaveJSProperty('scrollWidth', 375)
})

test('all catalog previews and templates load without missing assets', async ({ page }) => {
  test.setTimeout(90000)
  const errors = []
  page.on('pageerror', (e) => errors.push(page.url() + ' ' + e.message))
  page.on('response', (r) => {
    if (!r.ok() && r.status() !== 304) errors.push(r.url())
  })
  await page.goto('/')
  await expect(page.locator('main h1')).toBeVisible()
  for (const c of [...catalog.components, ...catalog.templates]) {
    const path = c.path ? 'template/' : 'component/'
    const files = c.path
      ? [c.path]
      : [...new Set(c.sections.map((s) => 'design/gallery/' + s.page + '.html'))]
    await page.evaluate((hash) => {
      location.hash = hash
    }, path + c.id)
    for (const file of files) {
      const body = page.frameLocator('iframe[src^="/' + file + '?"]').locator('body')
      await expect(body).not.toBeEmpty()
    }
    await expect(page.locator('#markup code').first()).not.toBeEmpty()
  }
  expect(errors).toEqual([])
})
