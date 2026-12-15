import type { Proposal, Choice, Desk } from '../../types/desk'
import type { Session } from '../../state/session.svelte'
import { referenceApp, describeReference } from './references'

export function showChat() {
  // The host owns the conversation. This message only switches panes.
  if (parent !== window) parent.postMessage({ type: 'mano-trick-show-chat' }, '*')
}

export function suggest(m: Session, replace?: string, request = crypto.randomUUID()) {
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

export function discard(m: Session, id: string) {
  m.perform(async (active) => {
    await m.send('discard_draft', { draft: id })
    if (!active()) return
    await m.refresh()
    if (!active() || m.draftId !== id) return
    m.visit({ view: 'list', replace: true })
    if (m.phone) showChat()
  })
}

export function candidate(m: Session, entry: Choice) {
  const app = entry.ref ? referenceApp(m, entry.ref) : undefined
  const src = entry.ref && m.reference(entry.ref)
  return {
    ...entry,
    app,
    detail: !app
      ? entry.reason || 'Access needs a new check'
      : src
        ? describeReference(src)
        : 'Trick',
  }
}

const normalized = (name: string) => name.trim().normalize('NFKC').toLowerCase()

export function matching(m: Session, name: string) {
  if (m.comparison?.name === name.trim())
    return m.workspace.desks.find((d) => d.id === m.comparison?.desk)
  return m.workspace.desks.find((d) => normalized(name) === normalized(d.name))
}

export function revision(draft: Proposal, desk?: Desk) {
  return [draft.version, desk?.id, desk?.rev].join('/')
}
