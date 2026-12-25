import { Menu } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useId, useState } from 'react'
import { ProjectWorkspace } from '@/pages/project/project-workspace'
import { AuthenticatedLayout } from '@/features/auth/components/authenticated-layout'
import { Button } from '@/components/ui/button'
import { ImageRegionShortcuts } from '@/features/annotation/components/image-region-shortcuts'
import type { LabelEditorRoute } from '@/features/labels/types'
import type { ProjectSection } from '@/features/projects/types'

export function ProjectDetailPage(props: {
  projectId: string
  section: ProjectSection
  labelEditor?: LabelEditorRoute
  exampleId?: string
}) {
  const { t } = useTranslation()
  const navigationId = useId()
  const [navigationOpen, setNavigationOpen] = useState(
    () => sessionStorage.getItem('doccano.project-navigation') !== 'closed',
  )
  const label = navigationOpen
    ? t('react.hide-project-menu', 'Hide project menu')
    : t('react.show-project-menu', 'Show project menu')

  return (
    <AuthenticatedLayout
      shortcutDetails={
        props.section === 'object-detection' || props.section === 'segmentation' ? (
          <ImageRegionShortcuts segmentation={props.section === 'segmentation'} />
        ) : undefined
      }
      headerLeading={
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={label}
          title={label}
          aria-controls={navigationId}
          aria-expanded={navigationOpen}
          onClick={() => {
            sessionStorage.setItem('doccano.project-navigation', navigationOpen ? 'closed' : 'open')
            setNavigationOpen(!navigationOpen)
          }}
        >
          <Menu aria-hidden="true" />
        </Button>
      }
    >
      {(profile) => (
        <ProjectWorkspace
          {...props}
          username={profile.username}
          navigationId={navigationId}
          navigationOpen={navigationOpen}
        />
      )}
    </AuthenticatedLayout>
  )
}
