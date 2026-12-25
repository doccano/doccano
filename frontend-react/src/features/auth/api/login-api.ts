import { apiFetch } from '@/lib/api-client'

type SocialLink = { authorize_url?: string; redirect_path?: string }

export async function loadSocialLinks(
  signal: AbortSignal,
): Promise<Record<string, SocialLink> | undefined> {
  const response = await apiFetch('/v1/social/links/', { signal })
  if (response.ok) return response.json()
}

export function loginWithPassword(
  username: FormDataEntryValue | null,
  password: FormDataEntryValue | null,
) {
  return apiFetch('/v1/auth/login/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
}
