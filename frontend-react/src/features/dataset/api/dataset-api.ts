import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
import { loadProjectLabels } from '@/features/labels/api/labels-api'
import { getProjectLabelKinds } from '@/features/projects/utils'
import type { AssignmentStrategy, AssignmentWorkload, Example, ExamplePage } from '../types'

export const datasetQueryKey = (projectId: number) => ['dataset', projectId] as const

export async function loadExample(
  projectId: number,
  exampleId: string,
  signal: AbortSignal,
): Promise<Example> {
  const response = await apiFetch(`/v1/projects/${projectId}/examples/${exampleId}`, {
    signal,
  })
  if (!response.ok)
    throw new Error(t('react.could-not-load-example', 'Could not load the example.'))
  return response.json()
}

export async function updateExampleText(projectId: number, exampleId: string, text: string) {
  const response = await apiFetch(`/v1/projects/${projectId}/examples/${exampleId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text }),
  })
  if (!response.ok)
    throw new Error(t('react.could-not-update-example', 'Could not save the example.'))
}

async function requestExamples(projectId: number, params: URLSearchParams, signal: AbortSignal) {
  const response = await apiFetch(`/v1/projects/${projectId}/examples?${params}`, {
    signal,
  })
  if (!response.ok)
    throw new Error(t('react.could-not-load-the-dataset', 'Could not load the dataset.'))
  return response.json()
}

export function loadExamples(
  projectId: number,
  params: URLSearchParams,
  signal: AbortSignal,
): Promise<ExamplePage> {
  return requestExamples(projectId, params, signal)
}

export function locateExample(
  projectId: number,
  params: URLSearchParams,
  exampleId: number,
  signal: AbortSignal,
): Promise<{ offset: number | null }> {
  const lookup = new URLSearchParams(params)
  lookup.set('locate', String(exampleId))
  return requestExamples(projectId, lookup, signal)
}

export async function loadDatasetLabels(
  projectId: number,
  projectType: string,
  useRelation: boolean,
  signal: AbortSignal,
) {
  const kinds = getProjectLabelKinds(projectType, useRelation)
  const lists = await Promise.all(kinds.map((kind) => loadProjectLabels(projectId, kind, signal)))
  return [...new Set(lists.flat().map(({ text }) => text))].sort((left, right) =>
    left.localeCompare(right),
  )
}

async function updateDataset(
  projectId: number,
  path: string,
  method: 'POST' | 'DELETE',
  body?: object,
) {
  const response = await apiFetch(`/v1/projects/${projectId}/${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body && JSON.stringify(body),
  })
  if (!response.ok) throw new Error(t('react.the-request-failed', 'The request failed.'))
}

export function deleteExamples(projectId: number, ids: number[]) {
  if (!ids.length)
    throw new Error(t('react.select-examples-to-delete', 'Select examples to delete.'))
  return updateDataset(projectId, 'examples', 'DELETE', { ids })
}

export function deleteAllExamples(projectId: number) {
  return updateDataset(projectId, 'examples', 'DELETE', { ids: [] })
}

export function assignExample(projectId: number, example: number, assignee: number) {
  return updateDataset(projectId, 'assignments', 'POST', { example, assignee })
}

export function unassignExample(projectId: number, id: string) {
  return updateDataset(projectId, `assignments/${id}`, 'DELETE')
}

export function resetAssignments(projectId: number) {
  return updateDataset(projectId, 'assignments/reset', 'DELETE')
}

export function bulkAssignExamples(
  projectId: number,
  strategy: AssignmentStrategy,
  workloads: AssignmentWorkload[],
) {
  return updateDataset(projectId, 'assignments/bulk_assign', 'POST', {
    strategy_name: strategy,
    workloads,
  })
}
