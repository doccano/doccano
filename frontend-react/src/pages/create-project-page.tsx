import { useTranslation } from 'react-i18next'
import { CreateProjectForm } from '@/features/projects/components/create-project-form'
import { AuthenticatedLayout } from '@/features/auth/components/authenticated-layout'
import { Button } from '@/components/ui/button'

export function CreateProjectPage() {
  const { t } = useTranslation()
  return (
    <AuthenticatedLayout>
      {(profile) =>
        profile.is_staff ? (
          <CreateProjectForm />
        ) : (
          <div className="grid justify-items-start gap-3 p-4">
            <h1 className="text-2xl font-semibold tracking-tight">
              {t('react.create-project', 'Create project')}
            </h1>
            <p>
              {t(
                'react.you-don-t-have-permission-to-create-projects',
                'You don’t have permission to create projects.',
              )}
            </p>
            <Button asChild variant="outline">
              <a href="/projects/">{t('react.back-to-projects', 'Back to projects')}</a>
            </Button>
          </div>
        )
      }
    </AuthenticatedLayout>
  )
}
