import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { HeaderLinks } from './header-links'
import { HeaderMenu, type HeaderAccount } from './header-menu'
import { SiteBrand } from './site-brand'

type SiteHeaderProps = {
  showLogin?: boolean
  projectNavigation?: boolean
  projectsCurrent?: boolean
  account?: HeaderAccount
  leading?: ReactNode
  shortcutDetails?: ReactNode
}

export function SiteHeader({
  showLogin = false,
  projectNavigation = false,
  projectsCurrent = false,
  account,
  leading,
  shortcutDetails,
}: SiteHeaderProps) {
  const { t } = useTranslation()

  return (
    <header className="border-b bg-card">
      <nav
        className={
          projectNavigation
            ? 'flex min-h-16 items-center justify-end px-4'
            : 'mx-auto flex min-h-16 max-w-page items-center justify-between gap-1 px-gutter'
        }
        aria-label={t('react.main-navigation', 'Main navigation')}
      >
        {leading && <div className="mr-auto">{leading}</div>}
        {!projectNavigation && <SiteBrand />}
        <div className="flex items-center gap-1 sm:gap-2">
          <HeaderLinks
            loggedIn={Boolean(account)}
            projectNavigation={projectNavigation}
            projectsCurrent={projectsCurrent}
            showLogin={showLogin}
          />
          <HeaderMenu account={account} shortcutDetails={shortcutDetails} />
        </div>
      </nav>
    </header>
  )
}
