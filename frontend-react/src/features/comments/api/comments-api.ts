import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
import type { CommentPage } from '../types'

export const commentsKey = (projectId: number) => ['project-comments', projectId] as const

export async function loadComments(
  projectId: number,
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<CommentPage> {
  const response = await apiFetch(`/v1/projects/${projectId}/comments?${params}`, {
    signal,
  })
  if (!response.ok) throw new Error(t('react.could-not-load-comments', 'Could not load comments.'))
  return response.json()
}

export async function deleteComments(projectId: number, ids: number[]) {
  const response = await apiFetch(`/v1/projects/${projectId}/comments`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ids }),
  })
  if (!response.ok)
    throw new Error(t('react.could-not-delete-comments', 'Could not delete comments.'))
}

export async function createComment(projectId: number, exampleId: number, text: string) {
  const params = new URLSearchParams({ example: String(exampleId) })
  const response = await apiFetch(`/v1/projects/${projectId}/comments?${params}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok)
    throw new Error(t('react.could-not-post-comment', 'Could not post the comment.'))
}

export async function updateComment(projectId: number, commentId: number, text: string) {
  const response = await apiFetch(`/v1/projects/${projectId}/comments/${commentId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok)
    throw new Error(t('react.could-not-update-comment', 'Could not save the comment.'))
}
