import { useLayoutEffect, useRef, useState } from 'preact/hooks'
import { Button, Menu, Icon, Panel, Field, Tool, Group, Empty, contextProps, Problem } from './ui'
import { titleOf, referenceApp } from './references'
import { slots, stackLayout, reposition } from './workspace'
import './arrange.css'

export function member(desk, id) {
  for (const item of desk.items) {
    if (item.id === id) return item
    const child = item.children?.find((c) => c.id === id)
    if (child) return child
  }
}

export function extraActions(m, desk, item, stack) {
  const actions = []
  if (stack)
    actions.push({
      label: 'Take out of stack',
      run: () =>
        m.edit({ kind: 'take_out', desk: desk.id, rev: desk.rev, item: item.id, stack: stack.id }),
    })
  else actions.push({ label: 'Change position', run: () => m.show({ type: 'position', id: item.id }) })
  if (item.children)
    actions.push({
      label: 'Add to desk',
      run: () => m.show({ type: 'transfer', mode: 'copy', id: item.id }),
    })
  actions.push({
    label: 'Move to desk',
    run: () => m.show({ type: 'transfer', mode: 'move', id: item.id }),
  })
  return actions
}

function expand(m, id) {
  const expanded = m.expanded === id ? null : id
  m.update({ expanded })
  requestAnimationFrame(() => {
    const target = expanded
      ? document.querySelector('.stack-content')
      : document.querySelector('[data-placement="' + id + '"]')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  })
}

function Stack({ m, desk, item }) {
  const expanded = m.expanded === item.id
  const actions = [
    { label: 'Rename stack', run: () => m.show({ type: 'name-stack', id: item.id, rev: desk.rev }) },
    { label: 'Add to stack', run: () => m.show({ type: 'add-stack', id: item.id }) },
    ...extraActions(m, desk, item),
    { label: 'Ungroup', run: () => m.show({ type: 'ungroup', id: item.id }) },
  ]
  return (
    <div class="tile stack">
      <button
        class="launch"
        type="button"
        data-placement={item.id}
        onClick={() => expand(m, item.id)}
        aria-label={(expanded ? 'Close' : 'Open') + ' stack ' + item.name}
        aria-expanded={expanded}
        aria-controls={expanded ? 'expanded-stack' : undefined}
        {...contextProps(actions)}
      >
        <span class="stack-art" aria-hidden="true">
          {item.children.slice(0, 4).map((child) => (
            <span key={child.id}>
              <Icon name={referenceApp(m, child.ref)?.icon || 'square-lock-02'} />
            </span>
          ))}
        </span>
        <span class="ref-description">
          <span class="app-label">{item.name}</span>
          <span class="quiet">
            {item.children.length} {item.children.length === 1 ? 'item' : 'items'}
          </span>
        </span>
      </button>
      <div class="tile-actions">
        <Menu label={'Manage ' + item.name} items={actions} />
      </div>
    </div>
  )
}

function Expanded({ m, desk, item, Tile }) {
  const add = () => m.show({ type: 'add-stack', id: item.id })
  return (
    <section id="expanded-stack" class="stack-content" tabIndex="-1" aria-label={item.name + ' stack'}>
      <div class="bar wrap">
        <h3 class="major">{item.name}</h3>
        <div class="actions">
          <Tool label="Add to stack" icon="add-01" onClick={add} />
          <Tool label="Close stack" icon="cancel-01" onClick={() => expand(m, item.id)} />
        </div>
      </div>
      {!item.children.length ? (
        <Empty title="This stack is empty">Add an item from this desk.</Empty>
      ) : (
        <div class="stack-list">
          {item.children.map((child) => (
            <Tile key={child.id} m={m} desk={desk} item={child} stack={item} />
          ))}
        </div>
      )}
    </section>
  )
}

function ArrangeBar({ m, desk }) {
  const selected = m.selection
  return (
    <div class="arrange-bar">
      <div class="bar wrap">
        <span class="quiet" role="status">
          {selected.length} selected
        </span>
        <Button
          disabled={selected.length < 2}
          icon="grid-view"
          onClick={() => m.show({ type: 'name-stack', rev: desk.rev })}
        >
          Group
        </Button>
      </div>
      <p class="quiet">
        Drag or choose a position on this device. Select two or more items to create a shared stack.
      </p>
    </div>
  )
}

function Controls({ m, item }) {
  const name = titleOf(m, item)
  const selected = m.selection.includes(item.id)
  return (
    <div class="bar grab-bar">
      <span class="grip" aria-hidden="true">
        <Icon name="drag-drop-vertical" />
      </span>
      {!item.children && (
        <input
          type="checkbox"
          class="pana-checkbox"
          aria-label={'Select ' + name}
          checked={selected}
          onChange={() =>
            m.update({
              selection: selected
                ? m.selection.filter((id) => id !== item.id)
                : [...m.selection, item.id],
            })
          }
        />
      )}
      <Button
        small
        variant="ghost"
        aria-label={'Position ' + name}
        onClick={() => m.show({ type: 'position', id: item.id })}
      >
        Position
      </Button>
    </div>
  )
}

export function Grid({ m, desk, Tile }) {
  const ref = useRef()
  const order = slots(m.device.layouts?.[desk.id], desk)
  const items = new Map(desk.items.map((i) => [i.id, i]))
  const expanded = items.get(m.expanded)
  if (m.arranging && order.length < 1000) order.push(null)
  useLayoutEffect(() => {
    if (!m.arranging) return
    const root = ref.current
    const targets = () => Array.from(root.querySelectorAll('[data-slot]'))
    const drag = PanaDrag.attach({
      root,
      itemSelector: '[data-movable]',
      getId: (el) => el.dataset.movable,
      lists: () => targets().map((el, index) => ({ id: index, el })),
      itemsIn: () => [],
      ghostHost: (index) => targets()[index],
      onDrop: (id, target) => {
        if (target && desk.rev === m.desk()?.rev) reposition(m, desk, id, target.list)
      },
    })
    return () => drag.destroy()
  }, [m.arranging, desk.rev, desk.id])
  return (
    <>
      {m.arranging && <ArrangeBar m={m} desk={desk} />}
      <div ref={ref} class={'tiles board-slots' + (m.arranging ? ' arranging' : '')}>
        {order.map((id, index) => {
          const item = items.get(id)
          return (
            <div class="slot" data-slot={index} key={id || 'gap-' + index}>
              {item ? (
                <div
                  data-movable={item.id}
                  class={'movable' + (m.selection.includes(id) ? ' selected' : '')}
                >
                  {m.arranging && <Controls m={m} item={item} />}
                  {item.children ? (
                    <Stack m={m} desk={desk} item={item} />
                  ) : (
                    <Tile m={m} desk={desk} item={item} />
                  )}
                </div>
              ) : m.arranging ? (
                <span class="quiet empty-slot">Slot {index + 1}</span>
              ) : null}
            </div>
          )
        })}
      </div>
      {expanded?.children && <Expanded m={m} desk={desk} item={expanded} Tile={Tile} />}
    </>
  )
}

function NameStack({ m, desk, item }) {
  const [name, setName] = useState(item?.name || '')
  const create = (e) => {
    e.preventDefault()
    if (!name.trim()) return
    const data = { desk: desk.id, rev: m.modal.rev, name: name.trim() }
    if (item) m.edit({ ...data, kind: 'rename_stack', stack: item.id })
    else m.edit({ ...data, kind: 'group', items: m.selection }, { first: m.selection[0] })
  }
  return (
    <Panel m={m} title={item ? 'Rename stack' : 'New stack'} form>
      <form class="editor" onSubmit={create}>
        <Field
          label="Stack name"
          id="stack-name"
          value={name}
          autoFocus
          required
          maxLength={64}
          onInput={(e) => setName(e.target.value)}
        />
        {!item && (
          <p class="quiet">
            Group {m.selection.length} items at the first selected position. This changes membership on
            all devices.
          </p>
        )}
        <div class="buttons">
          <Button onClick={() => m.show(null)}>Cancel</Button>
          <Button type="submit" variant="primary" disabled={!name.trim() || m.busy}>
            {item ? 'Save changes' : 'Create stack'}
          </Button>
        </div>
      </form>
    </Panel>
  )
}

function Finish({ m, desk }) {
  const ref = useRef()
  useLayoutEffect(() => {
    const el = ref.current
    const close = () => m.show(null)
    el.addEventListener('close', close)
    PanaDialog.open(el)
    return () => {
      el.removeEventListener('close', close)
      PanaDialog.close(el)
    }
  }, [])
  return (
    <dialog
      ref={ref}
      role="alertdialog"
      class="pana-dialog pana-dialog--alert"
      aria-labelledby="finish-title"
      aria-describedby="finish-copy"
    >
      <div class="pana-dialog__header">
        <div class="pana-dialog__titles">
          <h2 id="finish-title" class="pana-dialog__title">
            Finish {desk.name}?
          </h2>
        </div>
      </div>
      <div class="pana-dialog__content">
        <Problem m={m} />
        <p id="finish-copy">
          Archive this desk on all devices. You can restore its items and layout later. Files,
          favorites, installed tricks and routines stay as they are.
        </p>
      </div>
      <div class="pana-dialog__footer">
        <Button autoFocus onClick={() => ref.current.close()} disabled={m.busy}>
          Cancel
        </Button>
        <Button
          variant="primary"
          disabled={m.busy}
          onClick={() => m.edit({ kind: 'finish', desk: desk.id, rev: m.modal.rev, confirmed: true })}
        >
          Finish desk
        </Button>
      </div>
    </dialog>
  )
}

export function ArrangeDialog({ m, desk }) {
  const { type, id, index, displaced, mode } = m.modal
  if (!desk) return null
  const item = member(desk, id)
  const cancel = (
    <Button variant="ghost" onClick={() => m.show(null)}>
      Cancel
    </Button>
  )
  if (id && !item)
    return (
      <Panel m={m} title="Item unavailable">
        This desk changed. Choose an item again.{cancel}
      </Panel>
    )
  const order = slots(m.device.layouts?.[desk.id], desk)
  const current = { desk: desk.id, rev: desk.rev }
  if (type === 'finish') return <Finish m={m} desk={desk} />
  if (type === 'name-stack') return <NameStack m={m} desk={desk} item={item} />
  if (type === 'ungroup') {
    const next = stackLayout(order, item)
    return (
      <Panel m={m} title="Ungroup stack?" form>
        <p>Remove the stack on every device. These are the free positions on this device.</p>
        {!!item.children.length && (
          <Group label="Preview">
            {item.children.map((child) => (
              <div key={child.id} class="pana-group__row">
                <span>{titleOf(m, child)}</span>
                <span class="pana-group__value">Slot {next.indexOf(child.id) + 1}</span>
              </div>
            ))}
          </Group>
        )}
        <div class="buttons">
          {cancel}
          <Button
            variant="primary"
            disabled={m.busy}
            onClick={() =>
              m.edit({ ...current, kind: 'ungroup', item: id }, { layouts: { [desk.id]: next } })
            }
          >
            Ungroup
          </Button>
        </div>
      </Panel>
    )
  }
  if (type === 'add-stack') {
    const choices = desk.items.filter((i) => !i.children)
    return (
      <Panel m={m} title={'Add to ' + item.name}>
        {choices.length ? (
          <Group label="Move into this stack">
            {choices.map((c) => (
              <button
                type="button"
                key={c.id}
                class="pana-group__row"
                disabled={m.busy}
                onClick={() => m.edit({ ...current, kind: 'put_in_stack', stack: id, item: c.id })}
              >
                {titleOf(m, c)}
                <Icon name="add-01" />
              </button>
            ))}
          </Group>
        ) : (
          <p>Add an item to this desk first. Stacks cannot be nested.</p>
        )}
        {cancel}
      </Panel>
    )
  }
  if (type === 'position')
    return (
      <Panel m={m} title="Choose a position">
        <p>Move {titleOf(m, item)} on this device. Choose an occupied slot to review a swap.</p>
        <Group label="Position">
          {[...order, null].slice(0, 1000).map((key, i) => (
            <button
              type="button"
              class="pana-group__row"
              key={i}
              aria-label={'Slot ' + (i + 1)}
              disabled={id === key}
              onClick={() => reposition(m, desk, id, i)}
            >
              Slot {i + 1}
              <span class="quiet">{key ? titleOf(m, member(desk, key)) : 'Free'}</span>
            </button>
          ))}
        </Group>
        {cancel}
      </Panel>
    )
  if (type === 'swap') {
    const valid = order[index] === displaced
    return (
      <Panel m={m} title="Swap positions?" form>
        {valid ? (
          <p>
            Swap {titleOf(m, item)} and {titleOf(m, member(desk, displaced))} on this device?
          </p>
        ) : (
          <p>The layout changed. Choose a position again.</p>
        )}
        <div class="buttons">
          {cancel}
          {valid && (
            <Button variant="primary" onClick={() => reposition(m, desk, id, index, true)}>
              Swap
            </Button>
          )}
        </div>
      </Panel>
    )
  }
  if (type === 'transfer') {
    const destinations = m.data.desks.filter((d) => !d.archived && d.id !== desk.id)
    const verb = mode === 'move' ? 'Move' : 'Add'
    return (
      <Panel m={m} title={verb + ' to desk'}>
        <p>{titleOf(m, item)}</p>
        {destinations.length ? (
          <Group label="Choose a desk">
            {destinations.map((d) => (
              <button
                key={d.id}
                type="button"
                class="pana-group__row"
                disabled={m.busy}
                aria-label={verb + ' to ' + d.name}
                onClick={() => m.edit({ ...current, kind: mode, item: id, to: d.id, toRev: d.rev })}
              >
                {d.name}
                <Icon name="arrow-right-01" />
              </button>
            ))}
          </Group>
        ) : (
          <p>Create another desk before transferring items.</p>
        )}
        {cancel}
      </Panel>
    )
  }
}
