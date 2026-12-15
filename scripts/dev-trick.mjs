import { readFileSync } from 'node:fs'
import { apps, createHost, dir, sdk } from './trick-host.mjs'

// Only the local Vite demo supplies fictional messages.
async function demoChannels(host, request) {
  const now = Math.floor(Date.now() / 1000)
  const items = [
    ['Ana Vega', 'dm', '', 'Can you review the Home layout?', 4, true],
    ['Leo Torres', 'mention', 'design', '@Juan I added the dark theme.', 18, true],
    ['Sofía Paz', 'reply', 'desktop', 'It works on my phone now.', 45, false],
  ].map(([sender, kind, channel, text, minutes, unread], i) => ({
    id: 'demo-' + i,
    sender,
    kind,
    channel,
    text,
    sent: now - minutes * 60,
    unread,
  }))

  await host.call('supply_channels', {
    request,
    status: 'ready',
    share: '',
    items: JSON.stringify(items),
  })
}

export function devTrick() {
  return {
    name: 'desktop-dev',
    apply: 'serve',
    config: () => ({
      server: {
        host: '127.0.0.1',
        watch: process.platform === 'linux' ? { usePolling: true, interval: 350 } : {},
      },
    }),
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return readFileSync('src/desktop/index.html', 'utf8').replace(
          '<!-- app -->',
          `<script type="module">
            import { start } from '/src/desktop/main.ts'
            ${sdk}
            start(Trick({ id: '${dir}' }))
          </script>`,
        )
      },
    },
    async configureServer(server) {
      const host = createHost()
      server.httpServer.once('close', host.close)
      try {
        await host.run('install.sh')
        const channels = { id: 'com.adolfo.channels', name: 'Channels', icon: 'message-01' }
        await host.call('sync_library', { items: JSON.stringify([...apps, channels]) })
        const request = crypto.randomUUID()
        await host.call('request_channels', { request })
        await demoChannels(host, request)
      } catch (error) {
        host.close()
        throw error
      }

      server.middlewares.use(`/tricks/${dir}/_api`, async (req, res, next) => {
        if (req.method !== 'POST' || req.headers.origin !== 'http://' + req.headers.host) {
          return res.writeHead(403).end()
        }
        try {
          let body = ''
          req.setEncoding('utf8')
          for await (const chunk of req) {
            body += chunk
            if (body.length > 131072) return res.writeHead(413).end()
          }
          const [, group, name] = req.url.split('/')
          const data = JSON.parse(body)
          const result = group === 'notify' ? {} : await host.call(name, data, group)
          if (name === 'request_channels') await demoChannels(host, data.request)
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
