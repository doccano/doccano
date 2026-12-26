import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
import type { LabelKind } from '@/features/projects/types'
import type { ProjectLabel } from '../types'

export const projectLabelsKey = (projectId: number) => ['project-labels', projectId] as const

export const deleteProjectLabelsKey = (projectId: number, kind: LabelKind) =>
  ['delete-project-labels', projectId, kind] as const

export async function loadProjectLabels(
  projectId: number,
  kind: LabelKind,
  signal: AbortSignal,
): Promise<ProjectLabel[]> {
  const response = await apiFetch(`/v1/projects/${projectId}/${kind}-types`, {
    signal,
  })
  if (!response.ok) throw new Error(t('react.could-not-load-labels', 'Could not load labels.'))
  return response.json()
}

export async function deleteProjectLabels(projectId: number, kind: LabelKind, ids: number[]) {
  const response = await apiFetch(`/v1/projects/${projectId}/${kind}-types`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
  if (!response.ok) throw new Error(t('react.could-not-delete-labels', 'Could not delete labels.'))
}

export async function saveProjectLabel(
  projectId: number,
  kind: LabelKind,
  draft: Omit<ProjectLabel, 'id'>,
  id?: number,
): Promise<ProjectLabel> {
  const url = `/v1/projects/${projectId}/${kind}-types${id === undefined ? '' : `/${id}`}`
  const response = await apiFetch(url, {
    method: id === undefined ? 'POST' : 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(draft),
  })
  if (response.status === 400) {
    const errors = (await response.json()) as Record<string, unknown>
    const message = Object.values(errors)
      .flat()
      .filter((value): value is string => typeof value === 'string')
      .join(' ')
    throw new Error(message || 'Check the label fields and try again.')
  }
  if (response.status === 403)
    throw new Error(
      t(
        'react.the-server-denied-permission-to-save-this-label',
        'The server denied permission to save this label.',
      ),
    )
  if (!response.ok)
    throw new Error(
      t('react.could-not-save-the-label-try-again', 'Could not save the label. Try again.'),
    )
  return response.json()
}

export async function importProjectLabels(projectId: number, kind: LabelKind, file: File) {
  let parsed: unknown
  try {
    parsed = JSON.parse(await file.text())
  } catch {
    throw new Error(t('react.choose-a-valid-json-file', 'Choose a valid JSON file.'))
  }
  if (
    !Array.isArray(parsed) ||
    !parsed.length ||
    parsed.some((item) => !item || typeof item !== 'object' || Array.isArray(item))
  ) {
    throw new Error(
      t(
        'react.the-file-must-contain-a-json-array-with-at-least-one-label-object',
        'The file must contain a JSON array with at least one label object.',
      ),
    )
  }

  const body = new FormData()
  body.append('file', file)
  const response = await apiFetch(`/v1/projects/${projectId}/${kind}-type-upload`, {
    method: 'POST',
    body,
  })
  if (response.status === 400) {
    const errors: unknown = await response.json().catch(() => null)
    const messages = Array.isArray(errors)
      ? errors.flatMap((row, index) => {
          if (!row || typeof row !== 'object') return []
          const fields = Object.entries(row).flatMap(([field, value]) =>
            [value]
              .flat()
              .filter((item) => typeof item === 'string')
              .map((item) => `${field}: ${item}`),
          )
          return fields.length ? [`Label ${index + 1}: ${fields.join(' ')}`] : []
        })
      : []
    const detail =
      errors && typeof errors === 'object' && 'detail' in errors ? errors.detail : undefined
    throw new Error(
      typeof detail === 'string'
        ? detail
        : messages.slice(0, 3).join(' ') ||
            'Could not import labels. Check the file and try again.',
    )
  }
  if (response.status === 403)
    throw new Error(
      t(
        'react.the-server-denied-permission-to-import-labels',
        'The server denied permission to import labels.',
      ),
    )
  if (!response.ok)
    throw new Error(
      t('react.could-not-import-labels-try-again', 'Could not import labels. Try again.'),
    )
}

export function downloadProjectLabels(labels: ProjectLabel[]) {
  const config = labels.map(
    ({ id, text, prefix_key, suffix_key, background_color, text_color }) => ({
      id,
      text,
      prefixKey: prefix_key,
      suffixKey: suffix_key,
      backgroundColor: background_color,
      textColor: text_color,
    }),
  )
  const href = URL.createObjectURL(
    new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' }),
  )
  const link = document.createElement('a')
  link.href = href
  link.download = 'label_config.json'
  link.click()
  window.setTimeout(() => URL.revokeObjectURL(href), 0)
}
