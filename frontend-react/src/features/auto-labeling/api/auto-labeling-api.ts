import { t } from 'i18next'
import { getCsrfToken } from '@/lib/csrf'
import { apiFetch, LoginRequired } from '@/lib/api-client'
import { revertTemporaryFile, uploadTemporaryFile } from '@/lib/temporary-upload'
import type { AutoLabelingValues, AutoLabelingConfig, AutoLabelingTemplate } from '../types'

const base = (projectId: number) => `/v1/projects/${projectId}/auto-labeling`

async function request(projectId: number, path: string, init: RequestInit = {}) {
  const response = await apiFetch(base(projectId) + path, init)
  if (response.status === 401) throw new LoginRequired()
  if (!response.ok) {
    const error: unknown =
      response.status < 500 ? await response.json().catch(() => undefined) : undefined
    const detail = Array.isArray(error)
      ? error
      : error && typeof error === 'object'
        ? Object.values(error).flat()
        : [error]
    throw new Error(
      detail.filter((item): item is string => typeof item === 'string').join(' ') ||
        t('react.auto-labeling-request-error', 'The auto labeling request failed.'),
    )
  }
  return response
}

const write = (method: 'POST' | 'PUT', values: object): RequestInit => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(values),
})

export async function loadAutoLabelingStatus(
  projectId: number,
  signal: AbortSignal,
): Promise<{ configured: boolean }> {
  return (await request(projectId, '', { signal })).json()
}

export async function runAutoLabeling(projectId: number, exampleId: number) {
  await request(
    projectId,
    '?' + new URLSearchParams({ example: String(exampleId) }),
    write('POST', {}),
  )
}

export async function loadAutoLabelingConfigs(
  projectId: number,
  signal: AbortSignal,
): Promise<AutoLabelingConfig[]> {
  return (await request(projectId, '/configs', { signal })).json()
}

export async function loadAutoLabelingTemplates(
  projectId: number,
  task: string,
  signal: AbortSignal,
): Promise<string[]> {
  return (
    await request(projectId, '/templates?' + new URLSearchParams({ task_name: task }), { signal })
  ).json()
}

export async function loadAutoLabelingTemplate(
  projectId: number,
  name: string,
  signal: AbortSignal,
): Promise<AutoLabelingTemplate> {
  return (await request(projectId, '/templates/' + encodeURIComponent(name), { signal })).json()
}

export async function saveAutoLabelingConfig(
  projectId: number,
  values: AutoLabelingValues,
  config?: AutoLabelingConfig,
) {
  return request(
    projectId,
    config ? `/configs/${config.id}` : '/configs',
    write(config ? 'PUT' : 'POST', config ? { ...values, default: config.default } : values),
  )
}

export async function deleteAutoLabelingConfig(projectId: number, id: number) {
  await request(projectId, `/configs/${id}`, { method: 'DELETE' })
}

export async function testAutoLabelingRequest(
  projectId: number,
  values: Pick<AutoLabelingValues, 'model_name' | 'model_attrs'>,
  sample: string | File,
): Promise<unknown> {
  const csrf = getCsrfToken()
  const uploadId = typeof sample === 'string' ? undefined : await uploadTemporaryFile(sample, csrf)
  try {
    return await (
      await request(
        projectId,
        '/request-testing',
        write('POST', { ...values, text: uploadId ?? sample }),
      )
    ).json()
  } finally {
    if (uploadId) await revertTemporaryFile(uploadId, csrf).catch(() => undefined)
  }
}

export async function testAutoLabelingExtraction(
  projectId: number,
  values: Pick<AutoLabelingValues, 'task_type' | 'template'>,
  response: unknown,
): Promise<unknown> {
  return (
    await request(projectId, '/label-extractor-testing', write('POST', { ...values, response }))
  ).json()
}

export async function testAutoLabelingMapping(
  projectId: number,
  values: Pick<AutoLabelingValues, 'task_type' | 'label_mapping'>,
  response: unknown,
): Promise<unknown> {
  return (
    await request(projectId, '/label-mapper-testing', write('POST', { ...values, response }))
  ).json()
}
