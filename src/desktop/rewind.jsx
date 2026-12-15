import { useLayoutEffect, useState } from 'preact/hooks'
import { Banner, Button, Empty, Field, Group, Icon } from './ui'
import { placement } from './workspace'
import { describeReference, referenceApp } from './references'
import './rewind.css'

function showChat() {
  // The host owns the conversation. This message only switches panes.
  if (parent !== window) parent.postMessage({ type: 'mano-trick-show-chat' }, '*')
}

function suggest(m, replace, request = crypto.randomUUID()) {
  m.perform(
    async (active) => {
      if (replace) await m.send('discard_draft', { draft: replace })
      if (!active()) return
      const result = await m.send('request_rewind', { request })
      if (!active()) return
      await m.refresh()
      if (!active() || result.status !== 'waiting') return
      const text = `In Pana Desktop (${m.sdk.id}), use this conversation to propose a desk for review. Request ${request}. Verify my current access, use propose_desk with only supported references, then send a review card using the draft link. Never copy this conversation or save the desk. If unavailable use fail_rewind.`
      await m.sdk.notify(text, { showChat: true })
    },
    () => suggest(m, replace, request),
  )
}

function discard(m, id) {
  m.perform(async (active) => {
    await m.send('discard_draft', { draft: id })
    if (!active()) return
    await m.refresh()
    if (!active() || m.draftId !== id) return
    m.visit('list', null, null, { replace: true })
    if (m.phone) showChat()
  })
}

export function FromChat({ m }) {
  const drafts = m.data.drafts
  return (
    <>
      {drafts.length > 0 && (
        <Group label="From chat">
          {drafts.map((d) => {
            if (d.status === 'ready')
              return (
                <button
                  type="button"
                  key={d.id}
                  class="pana-group__row"
                  aria-label={'Review ' + d.name}
                  onClick={() => m.visit('review', null, null, { draftId: d.id })}
                >
                  <span>
                    Review <strong>{d.name}</strong>
                  </span>
                  <Icon name="arrow-right-01" />
                </button>
              )
            const waiting = d.status === 'waiting'
            return (
              <div class="pana-group__row wrap" key={d.id}>
                <span role="status">
                  {waiting ? 'Waiting for suggestions' : 'Could not get suggestions'}
                </span>
                <div class="actions">
                  {!waiting && (
                    <Button small disabled={m.busy} onClick={() => suggest(m, d.id)}>
                      Try again
                    </Button>
                  )}
                  <Button small disabled={m.busy} variant="ghost" onClick={() => discard(m, d.id)}>
                    {waiting ? 'Cancel' : 'Dismiss'}
                  </Button>
                </div>
              </div>
            )
          })}
        </Group>
      )}
      <div class="from-chat">
        <Button
          icon="message-01"
          variant="ghost"
          disabled={m.busy || drafts.some((d) => d.status === 'waiting')}
          onClick={() => suggest(m)}
        >
          Save from chat
        </Button>
      </div>
    </>
  )
}

function candidate(m, entry) {
  const app = entry.ref && referenceApp(m, entry.ref)
  const src = entry.ref && m.reference(entry.ref)
  return {
    ...entry,
    app,
    detail: !app ? entry.reason || 'Access needs a new check' : src ? describeReference(src) : 'Trick',
  }
}

const normalized = (name) => name.trim().normalize('NFKC').toLowerCase()
function matching(m, name) {
  if (m.comparison?.name === name.trim()) return m.data.desks.find((d) => d.id === m.comparison.desk)
  return m.data.desks.find((d) => normalized(name) === normalized(d.name))
}

function revision(draft, desk) {
  return [draft.version, desk?.id, desk?.rev].join('/')
}

export function Review({ m, draft }) {
  const [name, setName] = useState(draft.name)
  const desk = matching(m, name)
  const items = draft.choices.map((c) => candidate(m, c))
  const available = items.filter((i) => i.app).map((i) => i.id)
  const [checked, setChecked] = useState(available)
  const [observed, setObserved] = useState(revision(draft, desk))
  const selected = available.filter((id) => checked.includes(id))
  const changed = !!m.comparison || observed !== revision(draft, desk)
  const duplicate = (i) => desk && i.app && placement(desk, i.ref)
  const duplicates = items.filter((i) => selected.includes(i.id) && duplicate(i)).length
  // A quick rejection may arrive before the second click of a double-click.
  // Leave an unchanged save to Try again, which keeps the original operation.
  const retrying = m.error && m.device.outbox?.draft === draft.id
  const valid = name.trim() && selected.length > 0 && !desk?.archived && !retrying
  const saveLabel = changed ? 'Confirm changes' : desk ? 'Save changes' : 'Save desk'
  useLayoutEffect(() => {
    if (selected.length !== checked.length && !document.hidden) setChecked(selected)
  }, [draft.version, available.length])
  function rename(e) {
    const value = e.target.value
    setName(value)
    if (!changed) setObserved(revision(draft, matching(m, value)))
    if (m.comparison) m.comparison = null
    if (m.error) m.update({ error: null })
  }
  function save(e) {
    e.preventDefault()
    if (!valid || m.busy) return
    m.edit({
      kind: 'rewind',
      draft: draft.id,
      version: draft.version,
      name: name.trim(),
      desk: desk?.id,
      rev: desk?.rev,
      selected,
    })
  }

  return (
    <section class="rewind">
      <div class="bar">
        <Button variant="ghost" icon="arrow-left-01" onClick={() => m.visit('list')}>
          All desks
        </Button>
        {m.phone && parent !== window && (
          <Button variant="ghost" icon="message-01" onClick={showChat}>
            Back to chat
          </Button>
        )}
      </div>
      <h1 tabIndex="-1">Save as a desk</h1>
      <form class="editor" onSubmit={save}>
        <Field
          label="Desk name"
          required
          id="review-name"
          maxLength={64}
          value={name}
          onInput={rename}
          disabled={m.busy}
        />
        {changed && (
          <Banner title="Review the changes">
            The desk or access changed. Check the updated list before confirming.
          </Banner>
        )}
        {desk?.archived ? (
          <Banner title="That desk is finished">Choose a new name or restore the desk first.</Banner>
        ) : (
          desk && (
            <div class="comparison" role="status">
              <strong>Update {desk.name}</strong>
              <span>
                {selected.length - duplicates} to add · {duplicates} already here
              </span>
              <p class="quiet">Existing items and positions will stay in place.</p>
            </div>
          )
        )}
        {items.length ? (
          <Group
            label={
              <span class="bar wrap">
                <span>From this chat</span>
                <span aria-live="polite">{selected.length} selected</span>
              </span>
            }
          >
            {items.map((item) => {
              const { app, id } = item
              const has = !!duplicate(item)
              return (
                <label key={id} class="pana-group__row candidate">
                  <input
                    class="pana-checkbox"
                    type="checkbox"
                    disabled={!app || m.busy}
                    aria-label={app?.name || 'Unavailable'}
                    checked={selected.includes(id)}
                    onChange={(e) => {
                      setChecked(
                        e.target.checked ? [...selected, id] : selected.filter((i) => i !== id),
                      )
                      if (m.error) m.update({ error: null })
                    }}
                  />
                  <Icon name={app?.icon || 'information-circle'} size="lg" />
                  <span class="candidate-copy">
                    <span>{app?.name || 'Unavailable'}</span>
                    <span class="quiet">{item.detail}</span>
                  </span>
                  {has && <span class="quiet duplicate">Already here</span>}
                </label>
              )
            })}
          </Group>
        ) : (
          <Empty icon="message-01" title="No suggestions">
            Ask Pana for a desk with an installed trick, note or upload.
          </Empty>
        )}
        <p class="quiet review-note">
          <Icon name="information-circle" />
          Notes and tricks open by card. Files stay linked to the original upload. Your chat stays in
          Pana.
        </p>
        <div class="bar review-actions">
          <Button variant="ghost" disabled={m.busy} onClick={() => discard(m, draft.id)}>
            Cancel
          </Button>
          <Button type="submit" disabled={!valid || m.busy} variant="primary">
            {m.busy && m.device.outbox ? 'Saving…' : saveLabel}
          </Button>
        </div>
      </form>
    </section>
  )
}
