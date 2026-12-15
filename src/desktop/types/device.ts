import type { Change } from './desk'

export type Layout = (string | null)[]
export type Layouts = Record<string, Layout>
export interface Intent {
  layouts?: Layouts
  first?: string
}
export interface Outbox {
  operation: string
  kind: Change['kind']
  desk?: string
  draft?: string
  intent: Intent
}
export interface Device {
  channels?: boolean
  pins?: string[]
  home?: boolean
  startOnHome?: boolean
  last?: string
  layouts?: Layouts
  outbox?: Outbox | null
  undo?: { original?: string; desk?: string; layouts: Layouts } | null
  snapshots?: Record<string, number>
  quiet?: boolean
  quietStart?: string
  quietEnd?: string
  banners?: boolean
  count?: boolean
  details?: boolean
  sound?: boolean
  through?: number
  snoozed?: Record<string, number>
}
