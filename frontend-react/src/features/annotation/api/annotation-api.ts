import { apiFetch } from '@/lib/api-client'
import type {
  Category,
  AnnotationProgress,
  AnnotationChange,
  TextAnnotation,
  TextAnnotationChange,
  ImageRegion,
  RegionKind,
  RegionChange,
  SpanAnnotation,
  RelationAnnotation,
  SequenceChange,
} from '../types'

async function request(projectId: number, path: string, options: RequestInit) {
  const response = await apiFetch(`/v1/projects/${projectId}/${path}`, options)
  if (!response.ok) {
    const body: { detail?: string | string[] } | null = await response.json().catch(() => null)
    const detail = Array.isArray(body?.detail) ? body.detail.join(' ') : body?.detail
    throw new Error(
      detail ||
        (options.method ? 'Could not save the annotation.' : 'Could not load the annotation.'),
    )
  }
  return response
}

export async function loadCategories(
  projectId: number,
  exampleId: number,
  signal: AbortSignal,
): Promise<Category[]> {
  return (await request(projectId, `examples/${exampleId}/categories`, { signal })).json()
}

export async function loadAnnotationProgress(
  projectId: number,
  signal: AbortSignal,
): Promise<AnnotationProgress> {
  return (await request(projectId, 'metrics/progress', { signal })).json()
}

export async function changeAnnotation(
  projectId: number,
  exampleId: number,
  change: AnnotationChange,
) {
  const path = `examples/${exampleId}`
  const headers = { 'Content-Type': 'application/json' }
  switch (change.action) {
    case 'add':
      await request(projectId, `${path}/categories`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ label: change.label }),
      })
      break
    case 'remove':
      for (const id of change.categoryIds) {
        await request(projectId, `${path}/categories/${id}`, { method: 'DELETE', headers })
      }
      break
    case 'clear':
      await request(projectId, `${path}/categories`, { method: 'DELETE', headers })
      break
    case 'confirm':
      await request(projectId, `${path}/states`, { method: 'POST', headers, body: '{}' })
      break
  }
}

export async function loadTextAnnotations(
  projectId: number,
  exampleId: number,
  signal: AbortSignal,
): Promise<TextAnnotation[]> {
  return (await request(projectId, `examples/${exampleId}/texts`, { signal })).json()
}

export async function changeTextAnnotation(
  projectId: number,
  exampleId: number,
  change: TextAnnotationChange,
) {
  const collection = `examples/${exampleId}/texts`
  const path = 'id' in change ? `${collection}/${change.id}` : collection
  const headers = { 'Content-Type': 'application/json' }
  const method = change.action === 'add' ? 'POST' : change.action === 'update' ? 'PATCH' : 'DELETE'
  await request(projectId, path, {
    method,
    headers,
    body: 'text' in change ? JSON.stringify({ text: change.text }) : undefined,
  })
}

export async function loadImageRegions(
  projectId: number,
  exampleId: number,
  kind: RegionKind,
  signal: AbortSignal,
): Promise<ImageRegion[]> {
  return (await request(projectId, `examples/${exampleId}/${kind}`, { signal })).json()
}

function requestImageRegionChange(
  projectId: number,
  exampleId: number,
  kind: RegionKind,
  change: RegionChange,
) {
  const collection = `examples/${exampleId}/${kind}`
  const path = 'id' in change ? `${collection}/${change.id}` : collection
  const headers = { 'Content-Type': 'application/json' }
  const method = change.action === 'add' ? 'POST' : change.action === 'update' ? 'PATCH' : 'DELETE'
  return request(projectId, path, {
    method,
    headers,
    body: 'region' in change ? JSON.stringify(change.region) : undefined,
  })
}

export async function changeImageRegion(
  projectId: number,
  exampleId: number,
  kind: RegionKind,
  change: RegionChange,
) {
  await requestImageRegionChange(projectId, exampleId, kind, change)
}

export async function saveImageRegion(
  projectId: number,
  exampleId: number,
  kind: RegionKind,
  change: Extract<RegionChange, { action: 'add' | 'update' }>,
): Promise<ImageRegion> {
  return (await requestImageRegionChange(projectId, exampleId, kind, change)).json()
}

export async function loadSpans(
  projectId: number,
  exampleId: number,
  signal: AbortSignal,
): Promise<SpanAnnotation[]> {
  return (await request(projectId, `examples/${exampleId}/spans`, { signal })).json()
}

export async function loadRelations(
  projectId: number,
  exampleId: number,
  signal: AbortSignal,
): Promise<RelationAnnotation[]> {
  return (await request(projectId, `examples/${exampleId}/relations`, { signal })).json()
}

export async function changeSequence(projectId: number, exampleId: number, change: SequenceChange) {
  const collection = `examples/${exampleId}/${change.kind}`
  const path = 'id' in change ? `${collection}/${change.id}` : collection
  const headers = { 'Content-Type': 'application/json' }
  const method = change.action === 'add' ? 'POST' : change.action === 'update' ? 'PATCH' : 'DELETE'
  await request(projectId, path, {
    method,
    headers,
    body: 'fields' in change ? JSON.stringify(change.fields) : undefined,
  })
}
