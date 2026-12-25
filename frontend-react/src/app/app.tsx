import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { SiteHeader } from '@/components/layouts/site-header'
import { HomePage } from '@/pages/home-page'
import { LoginPage } from '@/pages/login-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { ProjectsPage } from '@/pages/projects-page'
import { CreateProjectPage } from '@/pages/create-project-page'
import { ProjectDetailPage } from '@/pages/project-detail-page'
import type { AppRoute } from './routes'

const pages = {
  home: HomePage,
  login: LoginPage,
  projects: ProjectsPage,
  createProject: CreateProjectPage,
  notFound: NotFoundPage,
}

export default function App({ page }: { page: AppRoute }) {
  const { t } = useTranslation()
  useEffect(() => {
    if (typeof page !== 'string') return
    document.title = {
      home: t('react.doccano-open-source-text-annotation', 'doccano | Open-source text annotation'),
      login: t('react.login-doccano', 'Login | doccano'),
      projects: t('react.projects-doccano', 'Projects | doccano'),
      createProject: t('react.create-project-doccano', 'Create project | doccano'),
      notFound: `${t('react.page-unavailable', 'Page unavailable')} | doccano`,
    }[page]
  }, [page, t])

  if (typeof page === 'object') return <ProjectDetailPage {...page} />

  const Page = pages[page]
  return (
    <>
      {(page === 'home' || page === 'login' || page === 'notFound') && (
        <SiteHeader showLogin={page === 'home'} />
      )}
      <Page />
    </>
  )
}
