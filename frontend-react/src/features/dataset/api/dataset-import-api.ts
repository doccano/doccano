import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
import { loadTaskStatus } from '@/lib/task-api'
import type { ImportFormat, ImportError } from '../types'

export async function loadImportFormats(
  projectId: number,
  signal: AbortSignal,
): Promise<ImportFormat[]> {
  const response = await apiFetch(`/v1/projects/${projectId}/catalog`, { signal })
  if (!response.ok)
    throw new Error(t('react.could-not-load-file-formats', 'Could not load file formats.'))
  return response.json()
}

export async function startDatasetImport(
  projectId: number,
  format: ImportFormat,
  options: Record<string, string>,
  uploadIds: string[],
) {
  const response = await apiFetch(`/v1/projects/${projectId}/upload`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...options, uploadIds, format: format.name, task: format.task_id }),
  }).catch(() => {
    throw new Error(
      t(
        'react.the-import-request-was-interrupted-check-the-dataset-before-trying-again',
        'The import request was interrupted. Check the dataset before trying again.',
      ),
    )
  })
  if (!response.ok) {
    throw new Error(
      t(
        'react.could-not-start-the-import-check-the-dataset-before-trying-again',
        'Could not start the import. Check the dataset before trying again.',
      ),
    )
  }
  const result: { task_id: string } = await response.json()
  return result.task_id
}

export async function loadDatasetImportStatus(taskId: string, signal: AbortSignal) {
  return loadTaskStatus<{ error: ImportError[] }>(taskId, signal)
}
