import 'pana:components'
import { render } from 'preact'
import { session } from './session'
import { Loading, Problem, Button, Banner } from './ui'
import { Library, Favorites } from './library'
import './style.css'
import './library.css'
import { Views, Desks, DeskDialogs } from './desks'
import { InboxButton, Side, Priority } from './inbox'
import { Home } from './home'

function Pending({ m }) {
  const p = m.pending
  if (!p) return null
  const waiting = p.status === 'pending'
  const stale = waiting && Date.now() - p.since > 60000
  return (
    <Banner
      title={
        stale
          ? 'Still waiting for Pana'
          : waiting
            ? 'Waiting for Pana'
            : p.status === 'ready'
              ? 'Your card is in chat'
              : p.status === 'unavailable'
                ? 'Item unavailable'
                : 'Could not get a card'
      }
    >
      <div class="bar wrap">
        {waiting
          ? 'Check the conversation for a reply.'
          : p.status === 'ready'
            ? 'Tap the card to open it.'
            : 'Check access with Pana.'}
        <div class="actions">
          {(stale || p.status === 'failed') && (
            <Button small onClick={() => m.ask(p)}>
              Try again
            </Button>
          )}
          <Button
            small
            variant="ghost"
            onClick={() => {
              m.update({ pending: null })
              ;(p.origin?.isConnected ? p.origin : document.querySelector('main h1'))?.focus()
            }}
          >
            Dismiss
          </Button>
        </div>
      </div>
    </Banner>
  )
}

function Desktop({ m }) {
  if (!m.data)
    return m.error ? (
      <main class="loading">
        <Problem m={m} />
      </main>
    ) : (
      <Loading />
    )
  const home = m.view === 'home'
  return (
    <div class={'shell' + (m.wide && m.side ? ' with-panel' : '') + (home ? ' home' : '')}>
      <Favorites m={m} />
      <main class="workspace">
        <div class="desktop-tools">
          <Views m={m} />
          <div class="inbox-action">
            <InboxButton m={m} />
          </div>
        </div>
        {!m.modal && !m.side && <Problem m={m} />}
        <Pending m={m} />
        {m.notice && (
          <Banner title={m.notice}>
            <Button small onClick={() => m.update({ notice: null })}>
              Dismiss
            </Button>
          </Banner>
        )}
        {home ? <Home m={m} /> : m.view === 'library' ? <Library m={m} /> : <Desks m={m} />}
      </main>
      <Side m={m} />
      <Priority m={m} />
      <DeskDialogs m={m} />
    </div>
  )
}

export function start(sdk) {
  const root = document.getElementById('desktop')
  root.replaceChildren()
  const m = session(sdk, () => render(<Desktop m={m} />, root))
  m.paint()
  m.refresh()
}
