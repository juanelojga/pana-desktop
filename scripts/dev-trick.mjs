import { readFileSync } from 'node:fs'
import { apps, createHost, dir, sdk } from './trick-host.mjs'

export function devTrick() {
  return {
    name: 'desktop-dev',
    apply: 'serve',
    config: () => ({
      server: {
        host: '127.0.0.1',
        watch: process.platform === 'linux' ? { usePolling: true, interval: 350 } : {},
      },
      optimizeDeps: { noDiscovery: true, include: ['preact', 'preact/jsx-dev-runtime'] },
    }),
    transformIndexHtml: {
      order: 'pre',
      handler() {
        return readFileSync('src/desktop/index.html', 'utf8').replace(
          '<!-- app -->',
          `<script type="module">
            import { start } from '/src/desktop/main.jsx'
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
        await host.call('sync_library', { items: JSON.stringify(apps) })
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
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(result))
        } catch (error) {
          next(error)
        }
      })
    },
  }
}
