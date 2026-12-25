import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { SiteHeader } from '@/components/layouts/site-header'
import { Button } from '@/components/ui/button'
import { useSession } from '../hooks/use-session'
import type { Profile } from '../types'

type AuthenticatedLayoutProps = {
  projectsCurrent?: boolean
  headerLeading?: ReactNode
  shortcutDetails?: ReactNode
  children: (profile: Profile) => ReactNode
}

export function AuthenticatedLayout({
  projectsCurrent,
  headerLeading,
  shortcutDetails,
  children,
}: AuthenticatedLayoutProps) {
  const { t } = useTranslation()
  const { profile, account, loadError, retry, logoutError } = useSession()

  return (
    <>
      <SiteHeader
        projectNavigation
        projectsCurrent={projectsCurrent}
        account={account}
        leading={profile ? headerLeading : undefined}
        shortcutDetails={shortcutDetails}
      />
      <main className="w-full px-3 py-4 sm:px-4">
        {logoutError && (
          <p role="alert" className="mb-3 text-sm text-destructive">
            {t('react.could-not-logout', 'Could not log out.')}
          </p>
        )}
        {profile ? (
          children(profile)
        ) : loadError ? (
          <div className="flex flex-wrap items-center gap-3 p-4">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-the-session', 'Could not load the session.')}
            </p>
            <Button variant="outline" onClick={retry}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : (
          <p role="status" className="p-4 text-sm text-muted-foreground">
            {t('react.loading-projects', 'Loading projects…')}
          </p>
        )}
      </main>
    </>
  )
}
