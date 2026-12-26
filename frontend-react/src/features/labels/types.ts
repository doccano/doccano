export type ProjectLabel = {
  id: number
  text: string
  prefix_key: string | null
  suffix_key: string | null
  background_color: string
  text_color: string
}

export type LabelEditorRoute = { mode: 'create' | 'import' } | { mode: 'edit'; labelId: string }
