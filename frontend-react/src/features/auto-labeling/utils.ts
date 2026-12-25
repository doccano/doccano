import type { AutoLabelingTaskType, AutoLabelingTemplate } from './types'

const taskTypes = {
  DocumentClassification: 'Category',
  SequenceLabeling: 'Span',
  Seq2seq: 'Text',
  ImageClassification: 'Category',
  ImageCaptioning: 'Text',
  Speech2text: 'Text',
} as const

export function autoLabelingTasksForProject(
  projectType: string,
): { name: string; type: AutoLabelingTaskType }[] {
  const names =
    projectType === 'IntentDetectionAndSlotFilling'
      ? ['DocumentClassification', 'SequenceLabeling']
      : [projectType]
  return names.flatMap((name) =>
    Object.hasOwn(taskTypes, name)
      ? [{ name, type: taskTypes[name as keyof typeof taskTypes] }]
      : [],
  )
}

type Schema = AutoLabelingTemplate['schema']
type ModelAttributes = Record<string, unknown>

export function isObjectField(property: Schema['properties'][string]) {
  return property.type === 'object' || property.anyOf?.some(({ type }) => type === 'object')
}

export function initialParameters(
  schema: Schema,
  existing: ModelAttributes = {},
): Record<string, string> {
  return Object.fromEntries(
    Object.entries(schema.properties).map(([name, property]) => {
      const value = existing[name] ?? property.const ?? property.default
      return [
        name,
        isObjectField(property) ? JSON.stringify(value ?? {}, null, 2) : String(value ?? ''),
      ]
    }),
  )
}

function parseObject(value: string): Record<string, unknown> | undefined {
  try {
    const result: unknown = JSON.parse(value)
    if (result && typeof result === 'object' && !Array.isArray(result))
      return result as Record<string, unknown>
  } catch {
    return undefined
  }
}

export function parseModelAttributes(
  schema: Schema,
  inputs: Record<string, string>,
  existing: ModelAttributes = {},
): { attributes: ModelAttributes } | { invalidField: string } {
  const attributes = { ...existing }
  for (const [name, property] of Object.entries(schema.properties)) {
    const value = inputs[name]
    if (isObjectField(property)) {
      const object = parseObject(value)
      if (!object) return { invalidField: name }
      attributes[name] = object
    } else {
      attributes[name] = value
    }
  }
  return { attributes }
}

export function parseLabelMapping(value: string): Record<string, string> | undefined {
  const mapping = parseObject(value)
  if (!mapping) return
  const entries = Object.entries(mapping)
  if (entries.every((entry): entry is [string, string] => typeof entry[1] === 'string'))
    return Object.fromEntries(entries)
}
