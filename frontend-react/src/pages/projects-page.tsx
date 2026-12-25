import { useTranslation } from 'react-i18next'
import { ProjectList } from '@/features/projects/components/project-list'
import { AuthenticatedLayout } from '@/features/auth/components/authenticated-layout'

export function ProjectsPage() {
  const { t } = useTranslation()
  return (
    <AuthenticatedLayout projectsCurrent>
      {(profile) => (
        <>
          <h1 className="sr-only">{t('header.projects', 'Projects')}</h1>
          <ProjectList canManage={profile.is_staff} />
        </>
      )}
    </AuthenticatedLayout>
  )
}
