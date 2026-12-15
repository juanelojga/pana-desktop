import 'pana:components'
import { mount, unmount } from 'svelte'
import App from './App.svelte'
import type { DesktopSDK } from './types/sdk'
import './style.css'
import './library.css'
import './references.css'
import './arrange.css'
import './desks.css'
import './rewind.css'
import './inbox.css'
import './home.css'

let app: ReturnType<typeof mount> | undefined
function stop() {
  if (app) void unmount(app)
  app = undefined
}

export function start(sdk: DesktopSDK) {
  stop()
  const target = document.getElementById('desktop')!
  target.replaceChildren()
  app = mount(App, { target, props: { sdk } })
}

if (import.meta.hot) import.meta.hot.dispose(stop)
