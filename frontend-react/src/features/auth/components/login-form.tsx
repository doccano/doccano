import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { loadSocialLinks, loginWithPassword } from '../api/login-api'

type SocialOption = { provider: string; href: string }

const loginErrors: Partial<Record<number, string>> = {
  400: 'The username or password is incorrect.',
  401: 'The username or password is incorrect.',
  403: 'Refresh the page and try logging in again.',
  429: 'Too many login attempts. Try again later.',
}

export function LoginForm() {
  const { t } = useTranslation()
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [socialOptions, setSocialOptions] = useState<SocialOption[]>([])

  useEffect(() => {
    const controller = new AbortController()

    async function loadSocialOptions() {
      try {
        const links = await loadSocialLinks(controller.signal)
        if (!links) return

        const options: SocialOption[] = []
        for (const [provider, link] of Object.entries(links)) {
          if (!link.authorize_url || !link.redirect_path) continue

          const url = URL.parse(link.authorize_url)
          const redirect = URL.parse(link.redirect_path, window.location.origin)
          if (url?.protocol !== 'https:' || redirect?.origin !== window.location.origin) continue

          url.searchParams.set('redirect_uri', redirect.href)
          options.push({ provider, href: url.href })
        }

        if (!controller.signal.aborted) setSocialOptions(options)
      } catch {
        // Password login remains available when social links cannot be loaded.
      }
    }

    void loadSocialOptions()
    return () => controller.abort()
  }, [])

  async function login(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (isSubmitting) return

    const fields = new FormData(event.currentTarget)
    setError('')
    setIsSubmitting(true)

    try {
      const response = await loginWithPassword(fields.get('username'), fields.get('password'))

      if (response.ok) {
        window.location.assign('/projects/')
        return
      }

      setError(loginErrors[response.status] ?? 'Login is unavailable right now. Try again later.')
    } catch {
      setError('Could not connect to doccano. Check your connection and try again.')
    }

    setIsSubmitting(false)
  }

  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">{t('user.login', 'Login')}</h1>
        <CardDescription>
          {t(
            'react.login-to-access-your-doccano-projects',
            'Log in to access your doccano projects.',
          )}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="grid gap-5" method="post" onSubmit={login} aria-busy={isSubmitting}>
          {error && (
            <p
              className="rounded-md border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              role="alert"
            >
              {error}
            </p>
          )}
          <div className="grid gap-2">
            <Label htmlFor="username">{t('user.username', 'Username')}</Label>
            <Input
              id="username"
              name="username"
              autoComplete="username"
              autoCapitalize="none"
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="password">{t('user.password', 'Password')}</Label>
            <Input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={isSubmitting}>
            {isSubmitting ? t('react.logging-in', 'Logging in…') : t('user.login', 'Login')}
          </Button>
        </form>
        {socialOptions.length > 0 && (
          <div className="mt-5 grid gap-2 border-t pt-5">
            {socialOptions.map(({ provider, href }) => (
              <Button key={provider} asChild variant="outline">
                <a href={href}>
                  {t('user.socialLogin', { defaultValue: 'Log in with {provider}', provider })}
                </a>
              </Button>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  )
}
