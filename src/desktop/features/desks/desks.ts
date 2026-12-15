import type { Desk } from '../../types/desk'
import type { Session } from '../../state/session.svelte'
import valley from '../../valley.svg'
import studio from '../../studio.svg'
import { placement } from '../../services/workspace'

export const covers: Record<string, string> = { valley, studio }

export const choices = [
  { label: 'Andes', value: 'valley' },
  { label: 'Studio', value: 'studio' },
  { label: 'Plain', value: 'plain' },
]

export function place(m: Session, desk: Desk, ref: string) {
  const existing = placement(desk, ref)
  if (existing) m.visit({ view: 'desk', deskId: desk.id, focus: existing.id })
  else m.edit({ kind: 'add', desk: desk.id, rev: desk.rev, ref })
}
