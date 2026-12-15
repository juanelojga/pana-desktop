export interface Shortcut {
  id: string
  ref: string
  children?: never
}
export interface Stack {
  id: string
  name: string
  children: Shortcut[]
  ref?: never
}
export type Item = Shortcut | Stack
export interface Desk {
  id: string
  rev: number
  archived: boolean
  name: string
  subtitle: string
  cover: string
  items: Item[]
}
export interface Choice {
  id: string
  ref?: string
  reason?: string
}
export interface Proposal {
  id: string
  status: 'ready'
  version: string
  name: string
  choices: Choice[]
}
export type Draft = Proposal | { id: string; status: 'waiting' | 'failed' }

type Revision = { desk: string; rev: number }
type Details = Pick<Desk, 'name' | 'subtitle' | 'cover'>
export type Change =
  | ({ kind: 'create'; include?: string } & Details)
  | { kind: 'undo'; original: string }
  | {
      kind: 'rewind'
      draft: string
      version: string
      name: string
      desk?: string
      rev?: number
      selected: string[]
    }
  | (Revision &
      (
        | ({ kind: 'rename' } & Details)
        | { kind: 'restore' }
        | { kind: 'finish'; confirmed: true }
        | { kind: 'remove' | 'ungroup'; item: string }
        | { kind: 'add'; ref: string }
        | { kind: 'relink'; item: string; ref: string }
        | { kind: 'group'; name: string; items: string[] }
        | { kind: 'rename_stack'; name: string; stack: string }
        | { kind: 'take_out' | 'put_in_stack'; item: string; stack: string }
        | { kind: 'move' | 'copy'; item: string; to: string; toRev: number }
      ))
export interface Receipt {
  found: true
  conflict?: false
  operation: string
  desk: string
  focus?: string
  undoable: boolean
  duplicate?: boolean
}
