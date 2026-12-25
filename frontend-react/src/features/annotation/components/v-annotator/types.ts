import type { SpanOffsets } from './offsets'

export type Entity = SpanOffsets & { id: number; label: number }
export type Relation = { id: number; from_id: number; to_id: number; type: number }
export type Label = {
  id: number
  text: string
  background_color: string
  prefix_key?: string | null
  suffix_key?: string | null
}

export type Position = { x: number; y: number }

export type Menu = Position &
  (
    | { kind: 'new-span'; offsets: SpanOffsets }
    | { kind: 'span'; id: number; current: number }
    | { kind: 'new-relation'; from: number; to: number }
    | { kind: 'relation'; id: number; current: number }
  )
