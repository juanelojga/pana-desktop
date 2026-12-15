import { Button, Tool, Empty, Panel, Group, Selector, Icon, Problem } from './ui'
import { pins, appActions, Emblem } from './library'
import './inbox.css'
import { DeliverySettings } from './settings'
import { Banner } from './ui'
import { dismiss, denied } from './delivery'

const modes = [
  { value: 'priority', label: 'Priority' },
  { value: 'inbox', label: 'Inbox only' },
  { value: 'off', label: 'Off' },
]

export function currentRule(m, source, category) {
  return m.data.rules.find((x) => x.source === source && x.category === category)?.mode || 'off'
}

function Rule({ m, source = 'desktop', category, label }) {
  return (
    <Selector
      label={label}
      value={currentRule(m, source, category)}
      options={modes}
      disabled={m.busy}
      onChange={(mode) => m.saveEvent('set_rule', { source, category, mode })}
    />
  )
}

function Preferences({ m }) {
  return (
    <>
      <p class="quiet">
        Choose which new Desktop updates reach your inbox on all devices. Priority appears first.
      </p>
      <Group label="Desktop">
        <Rule m={m} category="library" label="Library changes" />
      </Group>
      <DeliverySettings m={m} />
      {m.data.library.length > 0 && (
        <section>
          <h3>Tricks</h3>
          <p class="quiet">Choose alerts for listing and card changes in Desktop.</p>
          <div class="source-list">
            {m.data.library.map((app) => (
              <button
                key={app.id}
                class="launch compact"
                aria-label={'Settings for ' + app.name}
                onClick={() => m.openSide('source', app.id)}
              >
                <Emblem app={app} />
                <span class="app-label">{app.name}</span>
                <Icon name="arrow-right-01" />
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  )
}

function Source({ m }) {
  const app = m.app(m.sideSource)
  if (!app) return <Empty title="Unavailable">Check whether this trick is still installed.</Empty>
  const source = 'app:' + app.id
  const pin = pins(m).includes(app.id) ? 'Unpin' : 'Pin to favorites'
  return (
    <>
      <div class="bar wrap">
        <Emblem app={app} />
        <Button
          small
          onClick={() =>
            appActions(m, app.id)
              .find((x) => x.label === pin)
              ?.run()
          }
        >
          {pin}
        </Button>
      </div>
      <Group
        label="Desktop activity"
        helper="Listing changes include a new name or icon. Card updates report the result of your requests to Pana."
      >
        <Rule m={m} source={source} category="listing" label="Listing changes" />
        <Rule m={m} source={source} category="cards" label="Card updates" />
      </Group>
      <p class="quiet">
        No direct updates from this trick are available here. Check existing reminders in Pana.
      </p>
    </>
  )
}

function read(m, ids) {
  if (ids.length) m.saveEvent('mark_read', { ids: JSON.stringify(ids) })
}

export function describe(m, item) {
  const app = item.source?.startsWith('app:') ? m.app(item.source.slice(4)) : null
  if (!item.source || (!app && item.source !== 'desktop')) return { title: 'Unavailable' }
  if (item.category === 'library')
    return {
      title: 'Library updated',
      body: 'The list of installed tricks changed.',
      action: 'Show All tricks',
    }
  if (item.category === 'cards')
    return {
      app,
      title: app.name,
      body: item.reply ? 'Your card is in chat.' : 'Pana could not send a card.',
      action: 'Find in All tricks',
    }
  if (item.category === 'listing')
    return { app, title: app.name, body: 'Listing updated in Desktop.', action: 'Find in All tricks' }
  return { title: 'Unavailable' }
}

export function openAlert(m, item) {
  m.perform(async (active) => {
    const dest = await m.sdk.query('alert_target', { id: String(item.id) })
    if (!active()) return
    if (!dest?.ok || !dest.source || dest.source !== item.source) {
      await m.refresh()
      if (active()) m.displayError('This update is unavailable.')
      return
    }
    const { app, action } = describe(m, item)
    if (!action) return
    m.update({
      view: 'library',
      unplaced: false,
      side: null,
      modal: null,
      query: app?.name || '',
      editing: false,
    })
    const target = app
      ? Array.from(document.querySelectorAll('.library .launch')).find(
          (el) => el.dataset.app === app.id,
        )
      : document.getElementById('all-tricks')
    if (!target) throw Error('Missing destination')
    target.scrollIntoView({ block: 'nearest' })
    requestAnimationFrame(() => target.focus({ preventScroll: true }))
    if (!item.read) {
      await m.send('mark_read', { ids: JSON.stringify([item.id]) })
      if (active()) await m.refresh()
    }
  })
}

function Row({ m, item }) {
  const { title, body, app, action } = describe(m, item)
  const stamp = new Date(item.created * 1000)
  return (
    <article class={'update' + (item.read ? '' : ' unread')} aria-label={title}>
      <div class="actions">
        {app ? <Emblem app={app} /> : <Icon name={action ? 'grid-view' : 'square-lock-02'} />}
        <strong>{title}</strong>
      </div>
      {body && <p>{body}</p>}
      <div class="quiet">
        {item.read ? 'Read' : 'Unread'} ·{' '}
        <time dateTime={stamp.toISOString()}>
          {stamp.toLocaleString(undefined, {
            month: 'short',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
          })}
        </time>
      </div>
      <div class="actions wrap">
        {action && (
          <Button variant="secondary" small disabled={m.busy} onClick={() => openAlert(m, item)}>
            {action}
          </Button>
        )}
        {!item.read && (
          <Button small variant="ghost" disabled={m.busy} onClick={() => read(m, [item.id])}>
            Mark as read
          </Button>
        )}
      </div>
    </article>
  )
}

function Inbox({ m }) {
  const observed = m.data.inbox.filter((i) => !i.read).map((i) => i.id)
  return (
    <>
      <div class="bar wrap">
        <Button
          variant="ghost"
          small
          icon="settings-01"
          aria-label="Notification preferences"
          onClick={() => m.openSide('prefs')}
        >
          Preferences
        </Button>
        {!!observed.length && (
          <Button variant="ghost" small disabled={m.busy} onClick={() => read(m, observed)}>
            Mark all as read
          </Button>
        )}
      </div>
      {!m.data.inbox.length && (
        <Empty
          title="Your inbox is empty"
          icon="inbox"
          actions={<Button onClick={() => m.openSide('prefs')}>Choose updates</Button>}
        >
          Keep up with changes to your library and card requests.
        </Empty>
      )}
      {[true, false].map((priority) => {
        const rows = m.data.inbox.filter((i) => i.priority === priority)
        return rows.length ? (
          <section key={String(priority)}>
            <h3>{priority ? 'Priority' : 'Earlier'}</h3>
            {rows.map((i) => (
              <Row m={m} item={i} key={i.id} />
            ))}
          </section>
        ) : null
      })}
    </>
  )
}

export function InboxButton({ m }) {
  const total = m.device.count !== false && m.data.inbox.filter((i) => !i.read).length
  return (
    <Button
      icon={m.phone ? undefined : 'inbox'}
      small={m.phone}
      aria-label="Inbox"
      aria-expanded={!!m.side}
      variant="ghost"
      onClick={() => m.openSide(m.side ? null : 'inbox')}
    >
      Inbox{' '}
      {!!total && (
        <span class="pana-badge pana-badge--sm unread-count" title={total + ' unread'}>
          {total > 99 ? '99+' : total}
        </span>
      )}
    </Button>
  )
}

export function Side({ m }) {
  const { side } = m
  if (!side || (!m.wide && m.modal)) return null
  const title =
    side === 'inbox'
      ? 'Inbox'
      : side === 'source'
        ? m.app(m.sideSource)?.name || 'Trick settings'
        : 'Notification preferences'
  const close = () => m.openSide(null)
  const body = (
    <>
      {side !== 'inbox' && (
        <div>
          <Button
            variant="ghost"
            small
            icon="arrow-left-01"
            onClick={() => m.openSide(side === 'source' ? 'prefs' : 'inbox')}
          >
            {side === 'source' ? 'Preferences' : 'Inbox'}
          </Button>
        </div>
      )}
      {side === 'inbox' ? (
        <Inbox m={m} />
      ) : side === 'source' ? (
        <Source m={m} />
      ) : (
        <Preferences m={m} />
      )}
    </>
  )
  if (!m.wide)
    return (
      <Panel key={String(m.phone)} m={m} title={title} onDismiss={close}>
        {body}
      </Panel>
    )
  return (
    <aside class="inbox-panel" tabIndex="-1" aria-label={title}>
      <div class="bar">
        <h2>{title}</h2>
        <Tool label="Close" icon="cancel-01" onClick={close} />
      </div>
      {!m.modal && <Problem m={m} />}
      {body}
    </aside>
  )
}

export function Priority({ m }) {
  const item = m.data.inbox.find((i) => i.id === m.banner)
  if (!item || !item.source || item.read || denied() || !m.device.banners || m.modal || m.side)
    return null
  const info = describe(m, item)
  if (!info.action) return null
  return (
    <section class="priority" aria-label="Priority update">
      <Banner title={m.device.details ? info.title : 'New priority update'}>
        {m.device.details && <p>{info.body}</p>}
        <div class="actions wrap">
          <Button small variant="primary" disabled={m.busy} onClick={() => openAlert(m, item)}>
            Open
          </Button>
          <Button small onClick={() => dismiss(m, true)}>
            Snooze 10 min
          </Button>
          <Button small variant="ghost" onClick={() => dismiss(m)}>
            Dismiss
          </Button>
        </div>
      </Banner>
    </section>
  )
}
