import type { Receipt } from './desk'
import type { CardStatus, Workspace } from './workspace'

type Queries = {
  workspace: [undefined, Workspace]
  receipt: [{ operation: string }, Receipt | { found: false }]
  media_target: [
    { desk: string; item: string; ref: string },
    { file: string; name: string; revision: number },
  ]
  alert_target: [{ id: string }, { source?: string }]
}
export interface Events {
  request_channels: [{ request: string }, { status: 'pending' }]
  clear_channels: [Record<string, never>, unknown]
  request_open: [{ request: string; id: string }, { status: CardStatus }]
  request_rewind: [{ request: string }, { status: string }]
  discard_draft: [{ draft: string }, unknown]
  invalidate_reference: [{ ref: string; revision: string }, unknown]
  edit_desks: [
    { operation: string; change: string },
    Receipt | { conflict: true; found: false; match?: string | null },
  ]
  set_rule: [{ source: string; category: string; mode: string }, unknown]
  mark_read: [{ ids: string }, unknown]
}
type Reply<T> = ({ ok: true } & T) | { ok: false; error?: string }
export interface DesktopSDK {
  id: string
  query<K extends keyof Queries>(
    name: K,
    ...args: Queries[K][0] extends undefined ? [] : [Queries[K][0]]
  ): Promise<Reply<Queries[K][1]>>
  sendEvent<K extends keyof Events>(name: K, payload: Events[K][0]): Promise<Reply<Events[K][1]>>
  notify(text: string, options: { showChat: true }): Promise<unknown>
  openTrick?(id: string): Promise<unknown>
}
