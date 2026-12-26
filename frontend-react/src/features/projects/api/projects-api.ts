import { t } from 'i18next'
import { apiFetch, LoginRequired } from '@/lib/api-client'
import type {
  Project,
  ProjectPage,
  ProjectDetails,
  NewProject,
  ProjectSettingsPatch,
} from '../types'

export const projectsQueryKey = ['projects'] as const
export const projectDetailsKey = (id: string | number) => ['project', String(id)] as const

export class ProjectUnavailable extends Error {}

export async function loadProjectDetails(id: string, signal: AbortSignal) {
  const options = { signal }
  const [projectResponse, roleResponse] = await Promise.all([
    apiFetch(`/v1/projects/${id}`, options),
    apiFetch(`/v1/projects/${id}/my-role`, options),
  ])
  if (projectResponse.status === 401) throw new LoginRequired()
  if (projectResponse.status === 403 || projectResponse.status === 404)
    throw new ProjectUnavailable()
  if (
    !projectResponse.ok ||
    (!roleResponse.ok && roleResponse.status !== 404 && roleResponse.status !== 403)
  ) {
    throw new Error(t('react.could-not-load-the-project', 'Could not load the project.'))
  }

  const project: ProjectDetails = await projectResponse.json()
  const role: { rolename: string } | undefined = roleResponse.ok
    ? await roleResponse.json()
    : undefined
  return { project, isProjectAdmin: role?.rolename === 'project_admin' }
}

export async function loadProjects(
  query: URLSearchParams,
  signal: AbortSignal,
): Promise<ProjectPage> {
  const response = await apiFetch('/v1/projects?' + query, { signal })
  if (response.status === 401 || response.status === 403) throw new LoginRequired()
  if (!response.ok) throw new Error(t('react.could-not-load-projects', 'Could not load projects.'))
  return response.json()
}

function updateProjects(url: string, method: 'POST' | 'PATCH' | 'DELETE', body?: string) {
  return apiFetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body,
  })
}

export async function createProject(project: NewProject): Promise<Project> {
  const resourcetype =
    project.project_type === 'DocumentClassification'
      ? 'TextClassificationProject'
      : project.project_type + 'Project'
  const response = await updateProjects(
    '/v1/projects',
    'POST',
    JSON.stringify({ ...project, resourcetype }),
  )
  if (response.status === 401) throw new LoginRequired()
  if (response.status === 403)
    throw new Error(
      t(
        'react.the-server-denied-permission-to-create-a-project',
        'The server denied permission to create a project.',
      ),
    )
  if (!response.ok)
    throw new Error(
      t(
        'react.could-not-create-the-project-check-the-fields-and-try-again',
        'Could not create the project. Check the fields and try again.',
      ),
    )
  return response.json()
}

export async function updateProjectSettings(
  id: number,
  settings: ProjectSettingsPatch,
): Promise<ProjectDetails> {
  const response = await updateProjects(`/v1/projects/${id}`, 'PATCH', JSON.stringify(settings))
  if (response.status === 401) throw new LoginRequired()
  if (response.status === 403)
    throw new Error(
      t(
        'react.the-server-denied-permission-to-edit-project-settings',
        'The server denied permission to edit project settings.',
      ),
    )
  if (!response.ok)
    throw new Error(
      t(
        'react.could-not-save-project-settings-check-the-fields-and-try-again',
        'Could not save project settings. Check the fields and try again.',
      ),
    )
  return response.json()
}

export async function cloneProject(id: number): Promise<Project> {
  const response = await updateProjects(`/v1/projects/${id}/clone`, 'POST')
  if (!response.ok) throw new Error(t('react.the-request-failed', 'The request failed.'))
  return response.json()
}

export async function deleteProjects(ids: number[]) {
  const response = await updateProjects('/v1/projects', 'DELETE', JSON.stringify({ ids }))
  if (!response.ok) throw new Error(t('react.the-request-failed', 'The request failed.'))
}
