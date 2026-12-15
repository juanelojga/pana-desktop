import { useState } from 'preact/hooks'
import { Button, Panel, Empty, Field, Icon, Menu, contextProps } from './ui'
import { placement } from './workspace'
import { download } from './media'
import './references.css'

export function referenceApp(m, ref) {
  if (ref.startsWith('t:')) return m.app(ref.slice(2))
  const src = m.reference(ref)
  return src && { name: src.title, icon: src.kind === 'note' ? 'file-01' : 'archive-02' }
}

export function titleOf(m, item) {
  return item.children ? item.name : referenceApp(m, item.ref)?.name || 'Unavailable'
}

export function describeReference(src) {
  if (src.kind === 'note') return src.path
  const date = new Date(src.date + 'T00:00:00Z')
  return (
    'Uploaded ' +
    date.toLocaleDateString(undefined, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      timeZone: 'UTC',
    })
  )
}

export function ReferencePicker({ m, desk, item, choose }) {
  const [filter, setFilter] = useState('')
  const refs = m.data.refs.filter(
    (r) => m.reference(r.id) && (!item || (r.id[0] === item.ref[0] && r.id !== item.ref)),
  )
  const matches = refs.filter((r) =>
    (r.title + ' ' + describeReference(r))
      .toLocaleLowerCase()
      .includes(filter.trim().toLocaleLowerCase()),
  )
  return (
    <Panel m={m} title={item ? 'Relink' : 'Notes and files'}>
      <p class="quiet">
        Choose a reference Pana checked recently. Ask Pana again if an item is missing or its access
        check has expired.
      </p>
      {!!refs.length && (
        <Field
          type="search"
          aria-label="Find a reference"
          icon="search-01"
          placeholder="Name, date or path"
          value={filter}
          onInput={(e) => setFilter(e.target.value)}
        />
      )}
      {matches.length ? (
        <div class="picker">
          {matches.map((src) => {
            const has = placement(desk, src.id)
            return (
              <button
                type="button"
                key={src.id}
                class="launch compact"
                aria-label={(item ? 'Relink to ' : has ? 'Show ' : 'Add ') + src.title}
                disabled={m.busy || !!(item && has)}
                onClick={() =>
                  item
                    ? m.edit({
                        kind: 'relink',
                        desk: desk.id,
                        rev: desk.rev,
                        item: item.id,
                        ref: src.id,
                      })
                    : choose(m, desk, src.id)
                }
              >
                <Icon name={src.kind === 'note' ? 'file-01' : 'archive-02'} size="lg" />
                <span class="ref-description">
                  <strong>{src.title}</strong>
                  <span class="quiet">{describeReference(src)}</span>
                </span>
                {has ? (
                  <span class="quiet">{item ? 'On desk' : 'Show'}</span>
                ) : (
                  <Icon name={item ? 'link-01' : 'add-01'} />
                )}
              </button>
            )
          })}
        </div>
      ) : (
        <Empty title={refs.length ? 'No matches' : 'No references yet'} icon="file-01">
          {refs.length ? 'Try another search.' : 'Choose a note or an upload in chat to bring it here.'}
        </Empty>
      )}
      <Button onClick={() => m.ask({ references: true })}>Ask Pana for notes and files</Button>
      <Button variant="ghost" onClick={() => m.show(null)}>
        Cancel
      </Button>
    </Panel>
  )
}

export function RefTile({ m, desk, item, extra = [] }) {
  const src = m.reference(item.ref)
  const note = item.ref.startsWith('n:')
  const name = src?.title || (note ? 'Note unavailable' : 'File unavailable')
  const open = () => (note ? m.ask({ id: item.ref }) : download(m, desk, item))
  const relink = () => m.show({ type: 'relink', item: item.id })
  const approved = !!src?.excerpt && m.device.snapshots?.[item.ref] === src.revision
  const actions = []
  if (src) {
    actions.push({ label: note ? 'Ask Pana to open' : 'Download', run: open })
    if (src.excerpt)
      actions.push({
        label: approved ? 'Hide snapshot' : 'Show snapshot',
        run: () => {
          const snapshots = { ...m.device.snapshots }
          if (approved) delete snapshots[item.ref]
          else snapshots[item.ref] = src.revision
          if (m.store({ snapshots })) m.update({ error: null })
        },
      })
    actions.push({ label: 'Add to desk', run: () => m.show({ type: 'place', ref: item.ref }) })
  }
  actions.push({ label: 'Relink', run: relink }, ...extra, {
    label: 'Remove from desk',
    run: () => m.edit({ kind: 'remove', desk: desk.id, rev: desk.rev, item: item.id }),
  })
  const suffix = src?.title.split('.').pop()
  return (
    <div class="tile reference">
      <button
        type="button"
        class="launch"
        disabled={!src}
        aria-disabled={!!m.busy}
        data-placement={item.id}
        aria-label={src ? (note ? 'Ask Pana to open ' : 'Download ') + name : name}
        {...contextProps(actions)}
        onClick={() => {
          if (!m.busy) open()
        }}
      >
        {!src ? (
          <span class="emblem">
            <Icon name="square-lock-02" size="lg" />
          </span>
        ) : note ? (
          <span class="paper memo" aria-hidden="true">
            {approved ? (
              <span class="memo-lines">{src.excerpt}</span>
            ) : (
              <Icon name="file-01" size="lg" />
            )}
          </span>
        ) : (
          <span class="paper document" aria-hidden="true">
            <Icon name="download-04" size="lg" />
            <b>{suffix?.length <= 5 ? suffix.toUpperCase() : 'FILE'}</b>
          </span>
        )}
        <span class="ref-description">
          <span class="app-label">{name}</span>
          {src && <span class="quiet">{describeReference(src)}</span>}
          {approved && (
            <span class="quiet">
              Snapshot<span class="mobile-summary"> · {src.excerpt}</span>
            </span>
          )}
        </span>
      </button>
      {approved && <p class="snapshot-text">{src.excerpt}</p>}
      {!src && (
        <Button small onClick={relink}>
          Relink
        </Button>
      )}
      <div class="tile-actions">
        <Menu label={'Manage ' + name} items={actions} />
      </div>
    </div>
  )
}
