export type AutoLabelingTaskType = 'Category' | 'Span' | 'Text'

export type AutoLabelingValues = {
  model_name: string
  model_attrs: Record<string, unknown>
  template: string
  label_mapping: Record<string, string>
  task_type: AutoLabelingTaskType
}

export type AutoLabelingConfig = AutoLabelingValues & { id: number; default: boolean }

type SchemaProperty = {
  type?: string
  default?: unknown
  enum?: string[]
  const?: string
  anyOf?: SchemaProperty[]
}

export type AutoLabelingTemplate = {
  name: string
  schema: { title: string; properties: Record<string, SchemaProperty>; required?: string[] }
  template: string
}
