import { test, expect } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { preview } from 'vite'

const dir = 'com.juanelojga.desktop'
const manifest = JSON.parse(readFileSync(`${dir}/manifest.json`, 'utf8'))

test('the desktop trick can be installed, updated and removed', () => {
  expect(manifest).toMatchObject({ id: dir, name: 'Pana Desktop', entrypoint: 'gui/index.html' })
  expect(manifest.version).toBeTruthy()
  expect(readFileSync(`${dir}/SKILL.md`, 'utf8')).toContain(manifest.name)
  for (const hook of ['install', 'install', 'uninstall']) {
    execFileSync(`./${hook}.sh`, { cwd: dir })
  }
})

for (const id of [manifest.id, `${manifest.id}.beta`]) {
  test(`the packaged intro loads at /tricks/${id}/ and follows the host theme`, async ({ page }) => {
    // Serve only the committed GUI, without access to the standalone Explorer.
    const server = await preview({
      configFile: false,
      base: `/tricks/${id}/`,
      build: { outDir: `${dir}/gui` },
      preview: { host: '127.0.0.1', port: 0 },
    })
    try {
      const url = server.resolvedUrls.local[0]
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      page.on('requestfailed', request => errors.push(request.url()))
      page.on('response', response => {
        if (!response.ok() || !response.url().startsWith(url)) errors.push(response.url())
      })
      await page.setContent(`<iframe width="375" height="640" src="${url}?theme=dark"></iframe>`)
      const intro = page.frameLocator('iframe')
      await expect(intro.getByRole('heading', { name: 'Welcome to your desk' })).toBeVisible()
      await intro.locator('img').evaluate(image => image.decode())
      await expect(intro.locator('html')).toHaveJSProperty('scrollWidth', 375)
      await expect(intro.locator('html')).toHaveCSS('color-scheme', 'dark')

      await page.locator('iframe').evaluate(frame => {
        frame.width = '900'
        frame.contentWindow.postMessage({ type: 'pana:theme', theme: 'light' }, '*')
      })
      await expect(intro.locator('html')).toHaveCSS('color-scheme', 'light')
      await expect(intro.locator('html')).toHaveJSProperty('scrollWidth', 900)
      expect(errors).toEqual([])
    } finally {
      await server.close()
    }
  })
}
