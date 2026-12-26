import { t } from 'i18next'
import type { ProjectDetails } from '@/features/projects/types'
import { apiFetch } from '@/lib/api-client'

export async function updateProjectGuideline(
  id: number,
  guideline: string,
): Promise<ProjectDetails> {
  const response = await apiFetch(`/v1/projects/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ guideline }),
  })
  if (response.status === 403)
    throw new Error(
      t(
        'react.the-server-denied-permission-to-edit-the-guideline',
        'The server denied permission to edit the guideline.',
      ),
    )
  if (!response.ok)
    throw new Error(
      t(
        'react.could-not-save-the-guideline-editing-again-will-retry-autosave',
        'Could not save the guideline. Editing again will retry autosave.',
      ),
    )
  return response.json()
}
