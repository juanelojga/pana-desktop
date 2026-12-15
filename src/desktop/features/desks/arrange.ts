import type { Desk, Item, Stack } from '../../types/desk'
import type { Session } from '../../state/session.svelte'

export function member(desk: Desk, id?: string) {
  for (const item of desk.items) {
    if (item.id === id) return item
    const child = item.children?.find((c) => c.id === id)
    if (child) return child
  }
}

export function extraActions(m: Session, desk: Desk, item: Item, stack?: Stack) {
  const actions = []
  if (stack)
    actions.push({
      label: 'Take out of stack',
      run: () =>
        m.edit({ kind: 'take_out', desk: desk.id, rev: desk.rev, item: item.id, stack: stack.id }),
    })
  else
    actions.push({ label: 'Change position', run: () => m.show({ type: 'position', id: item.id }) })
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

export function expand(m: Session, id: string) {
  const expanded = m.expanded === id ? null : id
  m.update({ expanded })
  requestAnimationFrame(() => {
    const target = expanded
      ? document.querySelector<HTMLElement>('.stack-content')
      : document.querySelector<HTMLElement>('[data-placement="' + id + '"]')
    target?.focus({ preventScroll: true })
    target?.scrollIntoView({ block: 'nearest' })
  })
}
