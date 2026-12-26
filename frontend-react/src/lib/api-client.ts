import { getCsrfToken } from './csrf'

export class LoginRequired extends Error {}

export function apiFetch(path: string, options: RequestInit = {}) {
  const headers = new Headers(options.headers)
  if (!headers.has('Accept')) headers.set('Accept', 'application/json')
  const method = options.method?.toUpperCase() ?? 'GET'
  if (!['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(method) && !headers.has('X-CSRFToken')) {
    headers.set('X-CSRFToken', getCsrfToken())
  }
  return fetch(path, { ...options, headers })
}
