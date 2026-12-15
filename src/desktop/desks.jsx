import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Menu, Button, Empty, Panel, Field, Selector, Group, Switch, Tool, Banner, Icon } from './ui'
import { appActions, Launch, LaunchOptions, Emblem } from './library'
import { undo, placement } from './workspace'
import valley from './valley.svg'
import studio from './studio.svg'
import { referenceApp, titleOf, RefTile, ReferencePicker } from './references'
import { Grid, extraActions, ArrangeDialog, member } from './arrange'
import './desks.css'
import { FromChat, Review } from './rewind'

const covers = { valley, studio }
const choices = [
  { label: 'Andes', value: 'valley' },
  { label: 'Studio', value: 'studio' },
  { label: 'Plain', value: 'plain' },
]

export function Views({ m }) {
  const active = ['desk', 'review'].includes(m.view) ? 'list' : m.view
  const root = useRef()
  useLayoutEffect(() => {
    const el = root.current
    PanaTabs.attach(el)
    const change = (e) => {
      const view = e.detail.value
      m.visit(view)
      if (view !== 'list' && !!m.device.startOnHome !== (view === 'home'))
        m.store({ startOnHome: view === 'home' })
    }
    el.addEventListener('pana-change', change)
    return () => el.removeEventListener('pana-change', change)
  }, [])
  return (
    <nav
      class={m.phone ? 'pana-tabs' : 'pana-tabs pana-tabs--lg'}
      aria-label="Desktop views"
      ref={root}
    >
      <div class="pana-tabs__strip">
        {[
          ['home', 'Home'],
          ['library', 'All tricks'],
          ['list', 'Desks'],
        ].map(([id, label]) => (
          <button
            type="button"
            class="pana-tab"
            key={id}
            data-value={id}
            aria-current={id === active ? 'true' : undefined}
          >
            <span class="pana-tab__label" data-label={label}>
              {label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  )
}

function Cover({ desk, small }) {
  const art = covers[desk.cover]
  const Heading = small ? 'span' : 'h1'
  return (
    <div class={'cover' + (small ? ' mini' : '')}>
      {art && (
        <img
          src={art}
          alt=""
          onError={(e) => {
            e.currentTarget.hidden = true
          }}
        />
      )}
      <div class="cover-copy">
        <Heading class="cover-name" tabIndex={small ? undefined : -1}>
          {desk.name}
        </Heading>
        {desk.subtitle && <p>{desk.subtitle}</p>}
      </div>
    </div>
  )
}

function DeskList({ m }) {
  const list = m.data.desks.filter((d) => !d.archived)
  const archived = m.data.desks.filter((d) => d.archived)
  const create = () => m.show({ type: 'name' })
  return (
    <>
      <section class="desk-list">
        <div class="bar wrap">
          <h1 tabIndex="-1">Desks</h1>
          <Button icon="add-01" variant="primary" onClick={create}>
            New desk
          </Button>
        </div>
        <FromChat m={m} />
        {list.length ? (
          <div class="desk-cards">
            {list.map((d) => (
              <button
                key={d.id}
                class="desk-card"
                aria-label={'Open ' + d.name}
                data-desk={d.id}
                onClick={() => m.visit('desk', d.id)}
              >
                <Cover desk={d} small />
                <span class="bar">
                  <span class="quiet">
                    {d.items.length} {d.items.length === 1 ? 'item' : 'items'}
                  </span>
                  <Icon name="arrow-right-01" />
                </span>
              </button>
            ))}
          </div>
        ) : (
          <div class="first-desk">
            <Cover small desk={{ cover: 'valley', name: '', subtitle: '' }} />
            <Empty title="Make room for a project">
              Keep the tricks you use together on one desk. Choose New desk to get started.
            </Empty>
          </div>
        )}
      </section>
      {archived.length > 0 && (
        <Group label="Finished desks" helper="Restoring checks which references are still available.">
          {archived.map((d) => (
            <div key={d.id} class="pana-group__row">
              <span>{d.name}</span>
              <Button
                aria-label={'Restore ' + d.name}
                disabled={m.busy}
                onClick={() => m.edit({ kind: 'restore', desk: d.id, rev: d.rev })}
              >
                Restore
              </Button>
            </div>
          ))}
        </Group>
      )}
      <div class="home-choice">
        <Group
          label="On this device"
          helper="Open your last desk when you visit Desktop. Switch this off to return to Home or All tricks."
        >
          <Switch
            label="Start with Desks"
            checked={m.device.home}
            onChange={(home) => {
              if (m.store({ home })) m.update({ error: null })
            }}
          />
        </Group>
      </div>
    </>
  )
}

function NameForm({ m, modal }) {
  const desk = modal.desk ? m.desk(modal.desk) : null
  const [name, setName] = useState(desk?.name || '')
  const [subtitle, setSubtitle] = useState(desk?.subtitle || '')
  const [cover, setCover] = useState(desk?.cover || 'valley')
  const valid = name.trim().length > 0
  const submit = (e) => {
    e.preventDefault()
    if (!valid || m.busy) return
    const edit = desk
      ? { kind: 'rename', desk: desk.id, rev: modal.rev }
      : { kind: 'create', include: modal.include }
    m.edit({ ...edit, name: name.trim(), subtitle: subtitle.trim(), cover })
  }
  return (
    <Panel m={m} title={desk ? 'Rename desk' : 'New desk'} form>
      <form class="editor" onSubmit={submit}>
        <Cover small desk={{ cover, name: name || 'Your desk', subtitle }} />
        <Field
          id="desk-name"
          autoFocus
          required
          maxLength={64}
          label="Desk name"
          value={name}
          onInput={(e) => setName(e.target.value)}
        />
        <Field
          id="subtitle"
          label="Subtitle (optional)"
          maxLength={90}
          value={subtitle}
          onInput={(e) => setSubtitle(e.target.value)}
        />
        <Group label="Appearance">
          <Selector label="Cover" value={cover} options={choices} onChange={setCover} />
        </Group>
        <div class="buttons">
          <Button variant="ghost" disabled={m.busy} onClick={() => m.show(null)}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" disabled={!valid || m.busy}>
            {m.busy ? 'Saving…' : desk ? 'Save changes' : 'Create desk'}
          </Button>
        </div>
      </form>
    </Panel>
  )
}

export function place(m, desk, ref) {
  const existing = placement(desk, ref)
  if (existing) m.visit('desk', desk.id, existing.id)
  else m.edit({ kind: 'add', desk: desk.id, rev: desk.rev, ref })
}

function Place({ m, refKey }) {
  const app = referenceApp(m, refKey)
  if (!app)
    return (
      <Panel m={m} title="Unavailable">
        <p>This shortcut is no longer available.</p>
      </Panel>
    )
  const list = m.data.desks.filter((d) => !d.archived)
  return (
    <Panel m={m} title="Add to desk">
      <div class="actions">
        <Emblem app={app} />
        <strong>{app.name}</strong>
      </div>
      {list.length ? (
        <Group label="Choose a desk">
          {list.map((d) => {
            const has = placement(d, refKey)
            return (
              <button
                key={d.id}
                class="pana-group__row"
                type="button"
                disabled={m.busy}
                aria-label={(has ? 'Show in ' : 'Add to ') + d.name}
                onClick={() => place(m, d, refKey)}
              >
                <span>{d.name}</span>
                {has && <span class="pana-group__value">Show</span>}
                <Icon name={has ? 'arrow-right-01' : 'add-01'} />
              </button>
            )
          })}
        </Group>
      ) : (
        <p>Create a desk to keep this shortcut.</p>
      )}
      <Button icon="add-01" onClick={() => m.show({ type: 'name', include: refKey })}>
        New desk
      </Button>
    </Panel>
  )
}

function Picker({ m, desk }) {
  const [filter, setFilter] = useState('')
  const matches = m.data.library.filter((a) =>
    a.name.toLocaleLowerCase().includes(filter.trim().toLocaleLowerCase()),
  )
  return (
    <Panel m={m} title={'Add to ' + desk.name}>
      <Button icon="file-01" onClick={() => m.show({ type: 'references' })}>
        Notes and files
      </Button>
      <Field
        type="search"
        placeholder="Find a trick"
        aria-label="Find a trick"
        icon="search-01"
        value={filter}
        onInput={(e) => setFilter(e.target.value)}
      />
      {matches.length ? (
        <div class="picker">
          {matches.map((app) => {
            const ref = 't:' + app.id
            const has = placement(desk, ref)
            return (
              <button
                key={ref}
                type="button"
                class="launch compact"
                disabled={m.busy}
                aria-label={(has ? 'Show ' : 'Add ') + app.name}
                onClick={() => place(m, desk, ref)}
              >
                <Emblem app={app} />
                <span class="app-label">{app.name}</span>
                {has ? <span class="quiet">Show</span> : <Icon name="add-01" />}
              </button>
            )
          })}
        </div>
      ) : m.data.library.length ? (
        <Empty title="No matches">Try a different name.</Empty>
      ) : (
        <Empty
          title="No tricks yet"
          actions={<Button onClick={() => m.ask({ sync: true })}>Get my tricks</Button>}
        >
          Ask Pana for your installed tricks.
        </Empty>
      )}
    </Panel>
  )
}

function Conflict({ m, modal }) {
  const { change, intent } = modal
  const desk = m.desk(change.desk)
  const destination = change.to && m.desk(change.to)
  const retryable =
    !['undo', 'finish', 'restore', 'ungroup', 'group', 'put_in_stack', 'take_out'].includes(
      change.kind,
    ) &&
    (!change.to || destination)
  if (change.kind === 'undo')
    return (
      <Panel m={m} title="This desk changed">
        <p>Cannot undo this edit because an affected item changed. Your current desks are unchanged.</p>
        <Button onClick={() => m.visit('list')}>Review desks</Button>
      </Panel>
    )
  return (
    <Panel m={m} title="This desk changed" form>
      {desk ? (
        <>
          <p>
            Check the latest version of <strong>{desk.name}</strong> before applying your change.
          </p>
          <ul class="review-items">
            {desk.items.map((i) => (
              <li key={i.id}>{titleOf(m, i)}</li>
            ))}
          </ul>
          {destination && (
            <p>
              Destination <strong>{destination.name}</strong> now contains{' '}
              {destination.items.map((i) => titleOf(m, i)).join(', ') || 'no items'}.
            </p>
          )}
          {change.name && (
            <p>
              Rename to <strong>{change.name}</strong>
            </p>
          )}
        </>
      ) : (
        <p>This desk is no longer active.</p>
      )}
      <div class="buttons">
        <Button onClick={() => m.show(null)}>Cancel</Button>
        {!!desk && retryable && (
          <Button
            variant="primary"
            disabled={m.busy}
            onClick={() =>
              m.edit(
                { ...change, rev: desk.rev, ...(destination ? { toRev: destination.rev } : {}) },
                intent,
              )
            }
          >
            Apply again
          </Button>
        )}
      </div>
    </Panel>
  )
}

export function DeskDialogs({ m }) {
  const modal = m.modal
  if (!modal) return null
  if (modal.type === 'launch') return <LaunchOptions m={m} />
  if (modal.type === 'name') return <NameForm m={m} modal={modal} />
  if (modal.type === 'picker' && m.desk()) return <Picker m={m} desk={m.desk()} />
  if (modal.type === 'references' && m.desk())
    return <ReferencePicker m={m} desk={m.desk()} choose={place} />
  if (modal.type === 'relink' && m.desk()) {
    const item = member(m.desk(), modal.item)
    return item ? (
      <ReferencePicker m={m} desk={m.desk()} item={item} />
    ) : (
      <Panel m={m} title="Unavailable">
        This placement changed.
      </Panel>
    )
  }
  if (modal.type === 'place') return <Place m={m} refKey={modal.ref} />
  if (modal.type === 'conflict') return <Conflict m={m} modal={modal} />
  return <ArrangeDialog m={m} desk={m.desk()} />
}

export function Tile({ m, desk, item, stack }) {
  const extra = extraActions(m, desk, item, stack)
  if (!item.ref.startsWith('t:')) return <RefTile m={m} desk={desk} item={item} extra={extra} />
  const id = item.ref.slice(2)
  const app = m.app(id)
  const actions = [
    ...(app ? appActions(m, id) : []),
    ...extra,
    {
      label: 'Remove from desk',
      run: () => m.edit({ kind: 'remove', desk: desk.id, rev: desk.rev, item: item.id }),
    },
  ]
  return (
    <div class="tile">
      <Launch m={m} id={id} placement={item.id} actions={actions} />
      <div class="tile-actions">
        <Menu label={'Manage ' + (app?.name || 'unavailable shortcut')} items={actions} />
      </div>
    </div>
  )
}

function Board({ m, desk }) {
  const list = m.data.desks.filter((d) => !d.archived)
  const choices = list.map((d) => ({ value: d.id, label: d.name, run: () => m.visit('desk', d.id) }))
  const options = [
    { label: 'Get desk card', run: () => m.ask({ id: 'd:' + desk.id }) },
    { label: 'Rename desk', run: () => m.show({ type: 'name', desk: desk.id, rev: desk.rev }) },
    { label: 'New desk', run: () => m.show({ type: 'name' }) },
    ...(m.device.undo && (m.device.undo.original || m.device.undo.desk === desk.id)
      ? [{ label: 'Undo last change', run: () => undo(m) }]
      : []),
    { label: 'Finish desk', run: () => m.show({ type: 'finish', rev: desk.rev }) },
  ]
  const add = () => m.show({ type: 'picker' })
  return (
    <section class="desk-board">
      <div class="bar wrap">
        <Menu label="Switch desk" icon="arrow-down-01" items={choices}>
          Switch desk
        </Menu>
        <div class="actions">
          <Button icon="add-01" variant="primary" onClick={add}>
            Add
          </Button>
          <Menu label="Desk options" items={options} />
        </div>
      </div>
      {m.reviewed === desk.id && (
        <Banner title="Saved to Desks">
          <Button small disabled={m.busy} onClick={() => m.ask({ id: 'd:' + desk.id })}>
            Get desk card
          </Button>
        </Banner>
      )}
      <Cover desk={desk} />
      <div class="bar">
        <h2 class="major">
          {desk.items.some((i) => !i.ref?.startsWith('t:')) ? 'On this desk' : 'Shortcuts'}
        </h2>
        {!!desk.items.length && (
          <Button
            variant="ghost"
            aria-pressed={m.arranging}
            onClick={() => m.update({ arranging: !m.arranging, selection: [], expanded: null })}
          >
            {m.arranging ? 'Done' : 'Arrange'}
          </Button>
        )}
      </div>
      {!desk.items.length ? (
        <Empty title="Your desk is empty" actions={<Button onClick={add}>Add a shortcut</Button>}>
          Put an installed trick here to keep it close.
        </Empty>
      ) : (
        <Grid m={m} desk={desk} Tile={Tile} />
      )}
    </section>
  )
}

export function Desks({ m }) {
  if (m.view === 'review') {
    const draft = m.draft()
    if (draft) return <Review m={m} draft={draft} key={draft.id} />
    if (m.busy || m.device.outbox) return null
  }
  const desk = m.desk()
  return m.view === 'desk' && desk ? <Board m={m} desk={desk} /> : <DeskList m={m} />
}
