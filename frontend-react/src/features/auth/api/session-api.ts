import { apiFetch, LoginRequired } from '@/lib/api-client'
import { t } from 'i18next'
import type { Profile } from '../types'

export async function loadProfile(signal: AbortSignal): Promise<Profile> {
  const response = await apiFetch('/v1/me', { signal })
  if (response.status === 401 || response.status === 403) throw new LoginRequired()
  if (!response.ok)
    throw new Error(t('react.could-not-load-the-session', 'Could not load the session.'))
  return response.json()
}

export async function logoutSession() {
  const response = await apiFetch('/v1/auth/logout/', {
    method: 'POST',
  })
  if (!response.ok) throw new Error(t('react.could-not-logout', 'Could not log out.'))
}
