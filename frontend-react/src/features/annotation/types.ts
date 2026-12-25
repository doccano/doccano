export type Category = { id: number; label: number }

export type AnnotationProgress = { total: number; complete: number }

export type AnnotationChange =
  | { action: 'add'; label: number }
  | { action: 'remove'; categoryIds: number[] }
  | { action: 'clear' }
  | { action: 'confirm' }

export type TextAnnotation = { id: number; text: string }

export type TextAnnotationChange =
  | { action: 'add'; text: string }
  | { action: 'update'; id: number; text: string }
  | { action: 'remove'; id: number }
  | { action: 'clear' }

export type BoxGeometry = { x: number; y: number; width: number; height: number }

export type PolygonGeometry = { points: number[] }
export type RegionGeometry = BoxGeometry | PolygonGeometry
export type RegionFields = RegionGeometry & { label: number }
type RegionIdentity = { id: number; uuid: string; prob: number }

export type BoundingBox = BoxGeometry & { label: number } & RegionIdentity
export type Segment = PolygonGeometry & { label: number } & RegionIdentity
export type ImageRegion = BoundingBox | Segment
export type RegionTool = 'draw' | 'edit' | 'pan'
export type ImageTone = {
  brightness: number
  contrast: number
}
export type RegionAppearance = ImageTone & {
  names: boolean
  opacity: number
  stroke: number
}

export type RegionKind = 'bboxes' | 'segments'

export type RegionEdit =
  | { action: 'add'; region: RegionFields & { uuid?: string; prob?: number } }
  | { action: 'update'; uuid: string; region: Partial<RegionFields> }
  | { action: 'remove'; uuid: string }

export type RegionChange =
  | Extract<RegionEdit, { action: 'add' }>
  | { action: 'update'; id: number; region: Partial<RegionFields> }
  | { action: 'remove'; id: number }

export type SpanOffsets = { start_offset: number; end_offset: number }

export type SpanAnnotation = SpanOffsets & { id: number; label: number }

type RelationFields = { from_id: number; to_id: number; type: number }

export type RelationAnnotation = RelationFields & { id: number }

export type SequenceChange =
  | { kind: 'spans'; action: 'add'; fields: SpanOffsets & { label: number } }
  | { kind: 'spans'; action: 'update'; id: number; fields: { label: number } }
  | { kind: 'relations'; action: 'add'; fields: RelationFields }
  | { kind: 'relations'; action: 'update'; id: number; fields: { type: number } }
  | { kind: 'spans' | 'relations'; action: 'remove'; id: number }
  | { kind: 'spans'; action: 'clear' }
