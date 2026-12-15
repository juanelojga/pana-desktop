import { useLayoutEffect, useRef } from 'preact/hooks'
import { Button, Tool, Empty, Field, Icon, Menu, Panel, contextProps } from './ui'
import { placement } from './workspace'
import { TilePattern, TrickIcon, trickArt } from './trick-art'
import welcome from './desk.svg'

export function pins(m) {
  const ids = Array.isArray(m.device.pins) ? m.device.pins : []
  return [...new Set(ids.filter((id) => typeof id === 'string'))]
}

function save(m, ids, message) {
  if (!m.store({ pins: ids })) return
  m.update({ error: null })
  m.dismissToast()
  m.toast = PanaToast.show({ message, duration: 2400 })
}

function move(m, id, index) {
  const next = pins(m)
  if (!next.includes(id) || index < 0 || index >= next.length) return
  next.splice(next.indexOf(id), 1)
  next.splice(index, 0, id)
  save(m, next, 'Favorite moved')
}

export function appActions(m, id) {
  const ids = pins(m),
    index = ids.indexOf(id)
  const app = m.app(id)
  const result = []
  if (app) result.push({ label: 'Open', run: () => m.launch(id) })
  if (index < 0 && app)
    result.push({
      label: 'Pin to favorites',
      run: () => {
        if (!m.app(id) || pins(m).includes(id)) return
        save(m, [...pins(m), id], 'Pinned to favorites')
      },
    })
  if (index >= 0) {
    result.push({
      label: 'Unpin',
      run: () =>
        save(
          m,
          pins(m).filter((key) => key !== id),
          'Favorite removed',
        ),
    })
    if (index > 0) result.push({ label: 'Move up', run: () => move(m, id, index - 1) })
    if (index < ids.length - 1) result.push({ label: 'Move down', run: () => move(m, id, index + 1) })
  }
  if (app) result.push({ label: 'Notification settings', run: () => m.openSide('source', id) })
  if (app) result.push({ label: 'Add to desk', run: () => m.show({ type: 'place', ref: 't:' + id }) })
  return result
}

export function Emblem({ app }) {
  return (
    <span class="emblem" aria-hidden="true">
      <Icon name={app?.icon || 'square-lock-02'} size="lg" />
    </span>
  )
}

export function Launch({ m, id, compact = false, placement, actions, art }) {
  const app = m.app(id)
  const name = app?.name || 'Unavailable'
  const artwork = art || (app && trickArt(app))
  return (
    <button
      type="button"
      class={compact ? 'launch compact' : 'launch'}
      data-app={id}
      data-placement={placement}
      aria-label={app ? 'Open ' + name : name}
      disabled={!app}
      aria-disabled={app ? m.busy : undefined}
      aria-current={app && m.pending?.id === id ? 'true' : undefined}
      {...contextProps(actions || appActions(m, id))}
      onClick={() => m.launch(id)}
    >
      {artwork ? (
        <span
          class={compact || art ? 'trick-mark' : 'trick-mark shortcut-art'}
          aria-hidden="true"
          style={artwork.style}
        >
          <TrickIcon art={artwork} name={name} />
        </span>
      ) : (
        <Emblem app={app} />
      )}
      <span class="app-label" title={name}>
        {name}
      </span>
    </button>
  )
}

export function LaunchOptions({ m }) {
  const { id } = m.modal
  const app = m.app(id)
  if (!app)
    return (
      <Panel m={m} title="Trick unavailable">
        This trick is no longer listed.
      </Panel>
    )
  return (
    <Panel m={m} title={'Open ' + app.name}>
      <p>
        This version of Pana can’t open tricks directly from Desktop. Choose {app.name} in
        Pana’s app launcher or ask Pana for a card in chat.
      </p>
      <div class="actions wrap">
        <Button variant="primary" disabled={m.busy} onClick={() => m.ask({ id, origin: m.opener })}>
          Ask Pana in chat
        </Button>
        <Button variant="ghost" onClick={() => m.show(null)}>
          Cancel
        </Button>
      </div>
    </Panel>
  )
}

function Dock({ m, ids }) {
  const root = useRef()
  useLayoutEffect(() => {
    const el = root.current
    if (!el) return
    PanaOverflowList.attach(el)
    // OverflowList re-appends the indicator while measuring. Browsers drop
    // keyboard focus on detach, even if the element ends up in the same spot.
    const more = el.querySelector('[data-overflow-indicator]')
    let focused = false
    const track = () => {
      focused = true
    }
    const leave = (e) => {
      if (e.relatedTarget) focused = false
      else
        setTimeout(() => {
          focused = document.activeElement === more
        }, 0)
    }
    const edits = new MutationObserver((records) => {
      if (!focused || !el.isConnected || document.activeElement !== document.body) return
      if (records.some((r) => Array.from(r.removedNodes).includes(more))) {
        const target = more.hidden ? el.nextElementSibling : more
        target.focus({ preventScroll: true })
      }
    })
    edits.observe(el, { childList: true })
    more.addEventListener('focus', track)
    more.addEventListener('blur', leave)
    return () => {
      edits.disconnect()
      more.removeEventListener('focus', track)
      more.removeEventListener('blur', leave)
    }
  }, [])
  const manage = (e) => {
    e.currentTarget.focus({ preventScroll: true })
    m.show({ type: 'favorites' })
  }
  return (
    <nav class="dock" aria-label="Favorites">
      {ids.length ? (
        <div ref={root} class="pana-overflow-list">
          {ids.map((id) => (
            <Launch m={m} id={id} key={id} compact />
          ))}
          <Button variant="ghost" data-overflow-indicator data-label="More ({n})" onClick={manage} />
        </div>
      ) : (
        <Button
          variant="ghost"
          icon="grid-view"
          onClick={() => {
            m.visit('library')
            document.getElementById('all-tricks')?.focus()
          }}
        >
          All tricks
        </Button>
      )}
      <Tool label="Manage favorites" icon="star" onClick={manage} />
    </nav>
  )
}

export function Favorites({ m }) {
  const ids = pins(m)
  return (
    <>
      {m.view === 'home' ? null : m.compact ? (
        <Dock key={ids.join('/')} m={m} ids={ids} />
      ) : (
        <nav class="favorites" aria-label="Favorites">
          <div class="bar">
            <h2>Favorites</h2>
            <Tool
              label="Manage favorites"
              icon="settings-01"
              onClick={() => m.show({ type: 'favorites' })}
            />
          </div>
          <PinList m={m} editing={m.editing} />
        </nav>
      )}
      {m.modal?.type === 'favorites' && (
        <Panel m={m} title="Favorites">
          <PinList m={m} editing />
          <Button
            icon="grid-view"
            onClick={() => {
              m.visit('library', null, null, { editing: true })
              requestAnimationFrame(() => document.getElementById('all-tricks')?.focus())
            }}
          >
            Edit in All tricks
          </Button>
        </Panel>
      )}
    </>
  )
}

function PinList({ m, editing }) {
  const ids = pins(m)
  const root = useRef()
  useLayoutEffect(() => {
    if (!editing) return
    const el = root.current
    const drag = PanaDrag.attach({
      root: el,
      itemSelector: '[data-pin]',
      getId: (row) => row.dataset.pin,
      lists: () => [{ id: 'pins', el }],
      itemsIn: () => Array.from(el.querySelectorAll('[data-pin]')),
      ghostHost: () => el,
      onDrop: (id, target) => move(m, id, target.index),
    })
    return () => drag.destroy()
  }, [editing])
  return (
    <>
      {!ids.length && (
        <div class="hint">
          <div class="pin-art" aria-hidden="true">
            <span>
              <Icon name="file-01" />
            </span>
            <span>
              <Icon name="mail-01" />
            </span>
            <span>
              <Icon name="star" />
            </span>
          </div>
          <strong>No favorites yet</strong>
          <p>Choose Pin to favorites from a trick’s menu.</p>
        </div>
      )}
      <div ref={root} class="pin-list">
        {ids.map((id, i) => {
          const app = m.app(id),
            name = app?.name || 'Unavailable'
          return (
            <div class="pin" data-pin={id} key={id}>
              <div class="bar">
                <Launch m={m} id={id} compact />
                {(!app || editing) && (
                  <Tool
                    label={'Unpin ' + name}
                    icon="cancel-01"
                    onClick={() =>
                      save(
                        m,
                        ids.filter((x) => x !== id),
                        'Favorite removed',
                      )
                    }
                  />
                )}
              </div>
              {editing && (
                <div class="bar reorder" data-sheet-nodrag>
                  <span class="grip" aria-hidden="true">
                    <Icon name="drag-drop-vertical" />
                  </span>
                  <Tool
                    label={'Move ' + name + ' up'}
                    disabled={i === 0}
                    icon="arrow-up-02"
                    onClick={() => move(m, id, i - 1)}
                  />
                  <Tool
                    label={'Move ' + name + ' down'}
                    disabled={i === ids.length - 1}
                    icon="arrow-down-02"
                    onClick={() => move(m, id, i + 1)}
                  />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}

export function Library({ m }) {
  const list = m.data.library
  const matches = list.filter(
    (app) =>
      (!m.unplaced || !m.data.desks.some((d) => placement(d, 't:' + app.id))) &&
      app.name.toLocaleLowerCase().includes(m.query.trim().toLocaleLowerCase()),
  )
  const sync = () => m.ask({ sync: true })
  return (
    <section class="library">
      <div class={list.length ? 'library-head' : 'bar'}>
        <div class="library-title">
          <h1 tabIndex="-1" id="all-tricks">
            All tricks
          </h1>
          {list.length > 0 && <span>{list.length} installed</span>}
        </div>
        {list.length > 0 && (
          <div class="library-filter">
            <Field
              type="search"
              aria-label="Search tricks"
              placeholder="Search tricks"
              icon="search-01"
              value={m.query}
              onInput={(e) => m.update({ query: e.target.value })}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault()
                  m.update({ query: '' })
                }
                if (e.key === 'ArrowDown') {
                  e.preventDefault()
                  document.querySelector('.tiles .launch')?.focus()
                }
              }}
            />
            <Button
              aria-pressed={!!m.unplaced}
              variant={m.unplaced ? 'primary' : 'secondary'}
              onClick={() => m.update({ unplaced: !m.unplaced })}
            >
              Unplaced
            </Button>
          </div>
        )}
        {list.length > 0 && (
          <div class="actions">
            <Tool label="Refresh tricks with Pana" icon="refresh-01" onClick={sync} />
            <Button
              variant="ghost"
              aria-pressed={m.editing}
              onClick={() => m.update({ editing: !m.editing })}
            >
              {m.editing ? 'Done' : 'Edit'}
            </Button>
          </div>
        )}
      </div>
      {(m.editing || !list.length) && (
        <Button variant="ghost" onClick={() => m.visit('list')}>
          Manage desks
        </Button>
      )}
      {!list.length ? (
        <div class="onboard">
          <Empty
            title="Welcome to your desk"
            art={
              <div class="pana-empty-state__art">
                <img src={welcome} width="360" height="200" alt="" />
              </div>
            }
            actions={
              <Button variant="primary" icon="grid-view" disabled={m.busy} onClick={sync}>
                Get my tricks
              </Button>
            }
          >
            Ask Pana to bring your installed tricks here, then pin the ones you use most.
          </Empty>
        </div>
      ) : matches.length ? (
        <div class="tiles">
          {matches.map((app) => {
            const art = trickArt(app)
            return (
              <div
                class="tile"
                key={app.id}
                style={art.style}
                data-long={app.name.length > 12 || undefined}
              >
                <TilePattern pattern={art.pattern} />
                <Launch m={m} id={app.id} art={art} />
                <div class="tile-actions">
                  <Menu label={'Manage ' + app.name} items={appActions(m, app.id)} />
                </div>
                {m.editing && (
                  <Button variant="ghost" small onClick={() => appActions(m, app.id)[1].run()}>
                    {pins(m).includes(app.id) ? 'Unpin' : 'Pin'}
                  </Button>
                )}
              </div>
            )
          })}
        </div>
      ) : (
        <Empty
          title="No matches"
          icon="search-01"
          actions={
            <Button onClick={() => m.update({ query: '', unplaced: false })}>Clear search</Button>
          }
        >
          Try a different trick name.
        </Empty>
      )}
    </section>
  )
}
