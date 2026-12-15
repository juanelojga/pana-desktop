import { test, expect, apps, button, inspect, probes } from './trick.js'

const local = { id: 'com.adolfo.channels', name: 'Channels', icon: 'message-01' }
const samples = [
  ['Diego Sol', 'dm', '', 'Earlier unread', true],
  ['Sofía Paz', 'reply', 'desktop', 'It works on my phone now.', false],
  ['Leo Torres', 'mention', 'design', '@Juan I added the dark theme.', true],
  ['Ana Vega', 'dm', '', 'Can you review the Home layout?', true],
].map(([sender, kind, channel, text, unread], i) => ({
  id: 'sample-' + i,
  sender,
  kind,
  channel,
  text,
  sent: 1797346800 + i * 60,
  unread,
}))

async function supply(desktop, items, share = '', request = 'test', status = 'ready') {
  await desktop.call('supply_channels', { request, status, share, items: JSON.stringify(items) })
  await desktop.refresh()
}

for (const theme of ['light', 'dark']) {
  test(
    'Home previews and filters messages without reading or sending in ' + theme,
    async ({ desktop, page }) => {
      const launches = []
      await page.exposeFunction('testOpenTrick', (id) => launches.push(id))
      const pins = [apps[5], apps[0], apps[2], apps[3], apps[1]]
      await desktop.sync([...pins, local])
      await desktop.seedDevice(page, { startOnHome: true, pins: pins.map((item) => item.id) })
      await desktop.call('request_channels', { request: 'test' })
      await desktop.call('supply_channels', {
        request: 'test',
        status: 'ready',
        share: '',
        items: JSON.stringify(samples),
      })
      await desktop.open(page, '?theme=' + theme)
      const widget = page.getByRole('region', { name: 'Channels' })
      const rows = widget.getByRole('listitem')
      await expect(rows).toHaveCount(3)
      await expect(rows).toContainText(['Ana Vega', 'Leo Torres', 'Sofía Paz'])
      await expect(widget.getByRole('img', { name: 'Unread' })).toHaveCount(2)
      await inspect(page, 'channels', [...probes, [320, 568], [280, 410]])
      await page.setViewportSize({ width: 1280, height: 800 })
      await widget.getByRole('radio', { name: 'All' }).press('ArrowRight')
      await expect(widget.getByRole('radio', { name: 'Unread · 3' })).toBeChecked()
      await expect(rows).toContainText(['Ana Vega', 'Leo Torres', 'Diego Sol'])
      await button(widget, 'View all messages').press('Enter')
      await expect.poll(() => launches).toEqual([local.id])
      await expect(page.getByRole('dialog')).toHaveCount(0)
      expect(desktop.calls.every((name) => name === 'workspace')).toBe(true)
      expect(desktop.messages).toEqual([])
      expect(
        await page.evaluate(() => JSON.stringify([localStorage, sessionStorage, history.state])),
      ).not.toContain('Ana Vega')
      await desktop.sync(pins)
      await desktop.refresh()
      await expect(widget).toHaveCount(0)
    },
  )
}

test('a scheduled Channels snapshot survives reload and updates without chat', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.seedDevice(page, { startOnHome: true, channels: true })
  await desktop.open()
  await expect(button(page, 'Ask Pana to refresh')).toBeVisible()

  await desktop.call('request_channels', { request: 'first' })
  await supply(desktop, [samples[0]], 'verified-share', 'first')
  const rows = page.getByRole('list', { name: 'Messages sent to me' }).getByRole('listitem')
  await expect(rows).toHaveText([/Diego Sol/])
  await page.reload()
  await expect(rows).toHaveText([/Diego Sol/])

  await desktop.call('request_channels', { request: 'next' })
  await supply(desktop, [samples[1]], 'verified-share', 'next')
  await expect(rows).toHaveText([/Sofía Paz/])
  expect(desktop.calls.every((name) => name === 'workspace')).toBe(true)
  expect(desktop.messages).toEqual([])
})

test('shared Channels is opt-in, refreshes through Pana and uses only the verified share for cards', async ({
  desktop,
  page,
}) => {
  const launches = []
  await page.exposeFunction('testOpenTrick', (id) => launches.push(id))
  await desktop.sync([{ ...local, id: 'other.channels' }])
  await desktop.seedDevice(page, { startOnHome: true })
  await desktop.open()
  await button(page, 'Add Channels widget').click()
  await expect(button(page, 'View all messages')).toHaveCount(0)
  expect(desktop.messages).toEqual([])
  await button(page, 'Ask Pana to refresh').click()
  await expect.poll(() => desktop.messages.length).toBe(1)
  const request = desktop.messages[0].msg.match(/for request ([a-f0-9-]+)/)[1]
  await supply(desktop, samples, 'verified-share', request)
  await button(page, 'View all messages').click()
  await expect(page.getByRole('dialog', { name: 'Open Channels' })).toBeVisible()
  expect(launches).toEqual([])
  expect(desktop.messages).toHaveLength(1)
  await button(page, 'Ask Pana in chat').click()
  await expect.poll(() => desktop.messages.length).toBe(2)
  const card = desktop.messages[1].msg.match(/resolve_request ([a-f0-9-]+)/)[1]
  expect(desktop.messages[1].msg).not.toContain('verified-share')
  expect((await desktop.call('resolve_request', { request: card })).target).toEqual({
    id: local.id,
    name: 'Channels',
    share: 'verified-share',
  })
  await desktop.call('card_result', { request: card, status: 'unavailable' })
  await desktop.refresh()
  await expect(page.getByText('Ana Vega')).toHaveCount(0)
  await button(page, 'Remove Channels widget').click()
  await page.reload()
  await expect(button(page, 'Add Channels widget')).toBeVisible()
})

test('empty, unverified unread, unavailable, and unsupported launch states', async ({
  desktop,
  page,
}) => {
  await desktop.sync([local])
  await desktop.seedDevice(page, { startOnHome: true })
  await desktop.open()
  await button(page, 'View all messages').click()
  await expect(page.getByRole('dialog', { name: 'Open Channels' })).toBeVisible()
  await button(page, 'Cancel').click()
  await desktop.call('request_channels', { request: 'test' })
  await supply(desktop, [])
  await expect(page.getByText('No messages yet')).toBeVisible()
  await desktop.call('request_channels', { request: 'next' })
  await supply(desktop, [{ ...samples[0], unread: null, text: '<img src=x>' }], '', 'next')
  await expect(page.getByText('<img src=x>')).toBeVisible()
  await page.getByRole('radio', { name: 'Unread' }).click()
  await expect(page.getByText('Unread status unavailable')).toBeVisible()
  await desktop.call('request_channels', { request: 'denied' })
  await supply(desktop, [], '', 'denied', 'unavailable')
  await expect(page.getByText(/couldn’t verify your access/)).toBeVisible()
  expect(desktop.messages).toEqual([])
})

test('ending access removes shared previews and invalidates pending data', async ({
  desktop,
  page,
}) => {
  await desktop.sync()
  await desktop.seedDevice(page, { startOnHome: true, channels: true })
  await desktop.open()
  await desktop.call('request_channels', { request: 'test' })
  await supply(desktop, samples, 'verified-share')
  await expect(page.getByText('Ana Vega')).toBeVisible()
  await page.evaluate(() =>
    window.postMessage({ type: 'mano-access-ended', trick_id: 'com.adolfo.channels' }, '*'),
  )
  await expect(page.getByText('Ana Vega')).toHaveCount(0)
  await expect.poll(async () => (await desktop.call('workspace')).channels).toBeNull()
  await page.reload()
  await expect(button(page, 'Ask Pana to refresh')).toBeVisible()
  expect(desktop.messages).toEqual([])
})
