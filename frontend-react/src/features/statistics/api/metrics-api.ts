import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
import type { LabelKind } from '@/features/projects/types'

type MemberProgress = {
  total: number
  progress: { user: string; done: number }[]
}

type LabelDistribution = Record<string, Record<string, number>>

async function loadMetric<T>(projectId: number, metric: string, signal: AbortSignal): Promise<T> {
  const response = await apiFetch(`/v1/projects/${projectId}/metrics/${metric}`, {
    signal,
  })
  if (!response.ok)
    throw new Error(t('react.could-not-load-statistics', 'Could not load statistics.'))
  return response.json()
}

export function loadMemberProgress(projectId: number, signal: AbortSignal) {
  return loadMetric<MemberProgress>(projectId, 'member-progress', signal)
}

export function loadLabelDistribution(projectId: number, kind: LabelKind, signal: AbortSignal) {
  return loadMetric<LabelDistribution>(projectId, `${kind}-distribution`, signal)
}
