import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'

const githubUrl = 'https://github.com/doccano/doccano'

export function HeaderLinks({
  loggedIn,
  projectNavigation,
  projectsCurrent,
  showLogin,
}: {
  loggedIn: boolean
  projectNavigation: boolean
  projectsCurrent: boolean
  showLogin: boolean
}) {
  const { t } = useTranslation()

  return (
    <>
      {loggedIn ? (
        <Button asChild variant="ghost">
          <a href="/projects/" aria-current={projectsCurrent ? 'page' : undefined}>
            {t('header.projects', 'Projects')}
          </a>
        </Button>
      ) : (
        !projectNavigation && (
          <Button asChild variant="ghost">
            <a href={githubUrl}>GitHub</a>
          </Button>
        )
      )}
      {showLogin && (
        <Button asChild variant="ghost">
          <a href="/auth/">{t('user.login', 'Login')}</a>
        </Button>
      )}
    </>
  )
}
