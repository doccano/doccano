export type Example = {
  id: number
  text: string | null
  filename: string | null
  upload_name: string
  meta: Record<string, unknown>
  is_confirmed: boolean
  assignments: { id: string; assignee: string; assignee_id: number }[]
}

export type ExamplePage = {
  count: number
  next: string | null
  previous: string | null
  results: Example[]
}

export type AssignmentStrategy =
  | 'weighted_sequential'
  | 'weighted_random'
  | 'sampling_without_replacement'
export type AssignmentWorkload = { member_id: number; weight: number }
export type AssignmentChange = { example: number; assignee: number } | { assignment: string }
export type DatasetDialogKind = 'deleteSelected' | 'deleteAll' | 'assign' | 'reset'

export type DatasetRowData = {
  example: Example
  annotationHref?: string
  editHref?: string
}

type FormatProperty = { title: string; default: string; enum?: string[] }

export type ImportFormat = {
  name: string
  display_name: string
  accept_types: string
  task_id: string
  example: string
  properties: Record<string, FormatProperty>
}

export type ImportError = { filename?: string; line?: number; message: string }

export type DatasetKind = 'text' | 'image' | 'audio'

export type ColumnId = 'status' | 'content' | 'filename' | 'metadata' | 'assignees' | 'actions'

export type DatasetColumn = {
  id: ColumnId
  label: string
  sortField?: string
}
