import type { Change, Desk, Draft } from './desk'
import type { Intent } from './device'

export interface Trick {
  id: string
  name: string
  icon: string
}
export interface Reference {
  id: string
  kind: 'note' | 'file'
  title: string
  revision: number
  expires: number
  path?: string
  date?: string
  excerpt?: string
}
export interface Alert {
  id: number
  created: number
  source?: string
  category?: string
  reply?: boolean
  read: boolean
  priority: boolean
  resolved?: boolean
}
export type CardStatus = 'ready' | 'pending' | 'unavailable' | 'failed'
export interface ChannelMessage {
  id: string
  sender: string
  kind: 'dm' | 'mention' | 'reply'
  channel: string
  text: string
  sent: number
  unread: boolean | null
}
export interface ChannelPreview {
  target: string
  status: CardStatus | 'idle'
  items: ChannelMessage[]
  expires?: number
}
export interface Workspace {
  scope: string
  library: Trick[]
  channels: ChannelPreview | null
  desks: Desk[]
  drafts: Draft[]
  inbox: Alert[]
  rules: { source: string; category: string; mode: string }[]
  cursor: number
  synced: number | null
  requests: Record<string, CardStatus>
  refs: Reference[]
  refSync: number
  serverTime: number
}
export type Snapshot = Omit<Workspace, 'refs'> & { refs: (Reference & { deadline: number })[] }
export type View = 'home' | 'library' | 'favorites' | 'list' | 'desk' | 'review'
export interface Page {
  view: View
  deskId?: string | null
  draftId?: string | null
  focus?: string | null
  top?: number
  launch?: string
  deskButton?: string
  editing?: boolean
  query?: string
}
export type Navigation = { replace?: boolean } & (
  | { view: 'home' | 'list' }
  | { view: 'library' | 'favorites'; editing?: boolean; query?: string; keepFocus?: boolean }
  | { view: 'desk'; deskId: string; focus?: string; card?: 'desk' }
  | { view: 'review'; draftId: string; card?: 'draft' }
)
export type Side = 'inbox' | 'prefs' | 'source'
export type Arrange =
  | { type: 'position' | 'ungroup' | 'add-stack'; id: string }
  | { type: 'swap'; id: string; index: number; displaced: string }
  | { type: 'transfer'; id: string; mode: 'copy' | 'move' }
  | { type: 'name-stack'; id?: string; rev: number }
  | { type: 'finish'; rev: number }
export type Modal =
  | Arrange
  | { type: 'favorites' }
  | { type: 'picker' }
  | { type: 'references' }
  | { type: 'launch'; id: string }
  | { type: 'name'; desk: string; rev: number }
  | { type: 'name'; desk?: never; include?: string }
  | { type: 'place'; ref: string }
  | { type: 'relink'; item: string }
  | { type: 'conflict'; change: Change; intent: Intent }
export type Ask = { origin?: HTMLElement | null } & (
  | { sync: true; references?: never; id?: never }
  | { references: true; sync?: never; id?: never }
  | { id: string; sync?: never; references?: never }
)
export type Pending = Ask & {
  request: string | null
  before: number | null
  status: CardStatus
  since: number
}
export interface MenuItem {
  label: string
  value?: string
  run: () => void
}
