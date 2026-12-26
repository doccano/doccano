import type { TFunction } from 'i18next'
import type { DatasetKind, DatasetColumn } from './types'

const imageTypes = ['ImageClassification', 'ImageCaptioning', 'BoundingBox', 'Segmentation']

export function getDatasetKind(projectType: string): DatasetKind {
  if (projectType === 'Speech2text') return 'audio'
  return imageTypes.includes(projectType) ? 'image' : 'text'
}

export function getDatasetAnnotationHref(
  path: string | undefined,
  query: URLSearchParams,
  page: number,
  exampleId: number,
) {
  if (!path) return undefined
  const params = new URLSearchParams(query)
  params.delete('limit')
  params.delete('offset')
  params.set('page', String(page))
  params.set('example', String(exampleId))
  return `${path}?${params}`
}

export function getDatasetColumns(
  kind: DatasetKind,
  isAdmin: boolean,
  t: TFunction,
): DatasetColumn[] {
  const columns: DatasetColumn[] = [
    { id: 'status', label: t('react.status', 'Status'), sortField: 'status' },
    {
      id: 'content',
      label: {
        text: t('dataset.text', 'Text'),
        image: t('react.dataset-image', 'Image'),
        audio: t('react.dataset-audio', 'Audio'),
      }[kind],
      sortField: kind === 'text' ? 'text' : undefined,
    },
  ]
  if (kind !== 'text')
    columns.push({
      id: 'filename',
      label: t('react.filename', 'Filename'),
      sortField: 'upload_name',
    })
  columns.push({ id: 'metadata', label: t('dataset.metadata', 'Metadata'), sortField: 'metadata' })
  if (isAdmin)
    columns.push({
      id: 'assignees',
      label: t('react.assignees', 'Assignees'),
      sortField: 'assignee_name',
    })
  if (isAdmin && kind === 'text')
    columns.push({ id: 'actions', label: t('dataset.actions', 'Actions') })
  return columns
}
