import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'

type ExportFormat = { name: string; example: string }

export async function loadExportFormats(
  projectId: number,
  signal: AbortSignal,
): Promise<ExportFormat[]> {
  const response = await apiFetch(`/v1/projects/${projectId}/download-format`, { signal })
  if (!response.ok)
    throw new Error(t('react.could-not-load-export-formats', 'Could not load export formats.'))
  return response.json()
}

export async function startDatasetExport(
  projectId: number,
  format: string,
  exportApproved: boolean,
): Promise<string> {
  const response = await apiFetch(`/v1/projects/${projectId}/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ format, exportApproved }),
  })
  if (!response.ok)
    throw new Error(t('react.could-not-start-the-export', 'Could not start the export.'))
  const result: { task_id: string } = await response.json()
  return result.task_id
}

export function datasetDownloadUrl(projectId: number, taskId: string) {
  return `/v1/projects/${projectId}/download?${new URLSearchParams({ taskId })}`
}
