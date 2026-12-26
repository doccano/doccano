import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
type TaskStatus<T> =
  | { ready: false; result: null; error: null }
  | { ready: true; result: T; error: null }
  | { ready: true; result: null; error: { text: string } }

export async function loadTaskStatus<T>(
  taskId: string,
  signal: AbortSignal,
): Promise<TaskStatus<T>> {
  const response = await apiFetch(`/v1/tasks/status/${taskId}`, { signal })
  if (!response.ok)
    throw new Error(t('react.could-not-check-the-task-status', 'Could not check the task status.'))
  return response.json()
}
