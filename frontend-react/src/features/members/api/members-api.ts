import { apiFetch } from '@/lib/api-client'
import { t } from 'i18next'
import type { Member, Role, User } from '../types'

export const projectMembersKey = (projectId: number) => ['project-members', projectId] as const

export async function loadProjectMembers(
  projectId: number,
  signal: AbortSignal,
): Promise<Member[]> {
  const response = await apiFetch(`/v1/projects/${projectId}/members`, { signal })
  if (!response.ok)
    throw new Error(t('react.could-not-load-project-members', 'Could not load project members.'))
  return response.json()
}

export async function loadRoles(signal: AbortSignal): Promise<Role[]> {
  const response = await apiFetch('/v1/roles', { signal })
  if (!response.ok) throw new Error(t('react.could-not-load-roles', 'Could not load roles.'))
  return response.json()
}

export async function searchUsers(
  projectId: number,
  search: string,
  signal: AbortSignal,
): Promise<User[]> {
  const params = new URLSearchParams({ project_id: String(projectId), q: search })
  const response = await apiFetch('/v1/users?' + params, { signal })
  if (!response.ok) throw new Error(t('react.could-not-find-users', 'Could not find users.'))
  return response.json()
}

async function updateMembers(
  projectId: number,
  method: 'POST' | 'PATCH' | 'DELETE',
  body: object,
  id?: number,
) {
  const response = await apiFetch(
    `/v1/projects/${projectId}/members${id === undefined ? '' : `/${id}`}`,
    {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    },
  )
  if (!response.ok) {
    const errors = await response.json().catch(() => null)
    const details =
      errors && typeof errors === 'object'
        ? Object.values(errors)
            .flat()
            .filter((value) => typeof value === 'string')
            .join(' ')
        : ''
    throw new Error(
      details ||
        t('react.could-not-update-project-members', 'Could not update the project members.'),
    )
  }
}

export function addProjectMember(projectId: number, user: number, role: number) {
  return updateMembers(projectId, 'POST', { user, role })
}

export function updateProjectMemberRole(projectId: number, id: number, role: number) {
  return updateMembers(projectId, 'PATCH', { role }, id)
}

export function removeProjectMembers(projectId: number, ids: number[]) {
  return updateMembers(projectId, 'DELETE', { ids })
}

const roleNames: Record<string, string> = {
  project_admin: 'Project admin',
  annotator: 'Annotator',
  annotation_approver: 'Annotation approver',
}

export function roleLabel(name: string) {
  return Object.hasOwn(roleNames, name)
    ? t(`react.member-role-${name}`, { defaultValue: roleNames[name] })
    : name
}
