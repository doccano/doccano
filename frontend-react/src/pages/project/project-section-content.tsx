import { lazy, Suspense, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { CommentList } from '@/features/comments/components/comment-list'
import { Dataset } from '@/features/dataset/components/dataset'
import { LabelEditor } from '@/features/labels/components/label-editor'
import { LabelList } from '@/features/labels/components/label-list'
import type { LabelEditorRoute } from '@/features/labels/types'
import { MemberList } from '@/features/members/components/member-list'
import { ProjectOverview } from '@/features/projects/components/project-overview'
import type { ProjectDetails, ProjectSection } from '@/features/projects/types'
import { getAnnotationSection } from '@/features/projects/utils'
import { ProjectStatistics } from '@/features/statistics/components/project-statistics'
import { SettingsTabs } from './settings-tabs'

const GuidelineEditor = lazy(() => import('@/features/guideline/components/guideline-editor'))
const TextResponses = lazy(() => import('@/features/annotation/components/text-responses'))
const ImageRegions = lazy(() => import('@/features/annotation/components/image-regions'))
const SpanAnnotationPage = lazy(
  () => import('@/features/annotation/components/span-annotation-page'),
)
const Classification = lazy(() => import('@/features/annotation/components/classification'))
const DatasetEditor = lazy(() => import('@/features/dataset/components/dataset-editor'))
const DatasetExport = lazy(() => import('@/features/dataset/components/dataset-export'))
const DatasetImport = lazy(() => import('@/features/dataset/components/dataset-import'))

const annotationPages = {
  'text-classification': Classification,
  'image-classification': Classification,
  'sequence-to-sequence': TextResponses,
  'image-captioning': TextResponses,
  'speech-to-text': TextResponses,
  'object-detection': ImageRegions,
  segmentation: ImageRegions,
  'sequence-labeling': SpanAnnotationPage,
  'intent-detection-and-slot-filling': SpanAnnotationPage,
}

function Loading({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="p-4 text-sm text-muted-foreground">
      {children}
    </p>
  )
}

function UnavailableSection({
  title,
  description,
  children,
}: {
  title: string
  description?: string
  children?: ReactNode
}) {
  return (
    <Card className="px-6">
      <h1 className="text-xl font-semibold">{title}</h1>
      {description && <p className="text-sm text-muted-foreground">{description}</p>}
      {children}
    </Card>
  )
}

export function ProjectSectionContent({
  project,
  section,
  labelEditor,
  exampleId,
  isProjectAdmin,
  username,
}: {
  project: ProjectDetails
  section: ProjectSection
  labelEditor?: LabelEditorRoute
  exampleId?: string
  isProjectAdmin: boolean
  username: string
}) {
  const { t } = useTranslation()
  const projectId = project.id

  switch (section) {
    case 'home':
      return <ProjectOverview project={project} />
    case 'dataset':
      return <Dataset project={project} isProjectAdmin={isProjectAdmin} />
    case 'dataset/edit':
      return isProjectAdmin && project.is_text_project && exampleId ? (
        <Suspense fallback={<Loading>{t('generic.loading', 'Loading…')}</Loading>}>
          <DatasetEditor
            key={`${projectId}:${exampleId}`}
            projectId={projectId}
            exampleId={exampleId}
          />
        </Suspense>
      ) : (
        <UnavailableSection
          title={t('react.dataset-edit-unavailable', 'Dataset editing unavailable')}
        >
          <Button asChild variant="outline" className="self-start">
            <a href={`/projects/${projectId}/dataset/${window.location.search}`}>
              {t('react.back-to-dataset', 'Back to dataset')}
            </a>
          </Button>
        </UnavailableSection>
      )
    case 'dataset/import':
      return isProjectAdmin ? (
        <Suspense
          fallback={<Loading>{t('react.loading-import-form', 'Loading import form…')}</Loading>}
        >
          <DatasetImport key={projectId} projectId={projectId} />
        </Suspense>
      ) : (
        <UnavailableSection
          title={t('react.import-unavailable', 'Import unavailable')}
          description={t(
            'react.project-administrators-can-import-datasets',
            'Project administrators can import datasets.',
          )}
        />
      )
    case 'dataset/export':
      return isProjectAdmin ? (
        <Suspense
          fallback={<Loading>{t('react.loading-export-form', 'Loading export form…')}</Loading>}
        >
          <DatasetExport key={projectId} projectId={projectId} />
        </Suspense>
      ) : (
        <UnavailableSection
          title={t('react.export-unavailable', 'Export unavailable')}
          description={t(
            'react.project-administrators-can-export-datasets',
            'Project administrators can export datasets.',
          )}
        />
      )
    case 'labels':
      return labelEditor ? (
        <LabelEditor project={project} isProjectAdmin={isProjectAdmin} route={labelEditor} />
      ) : (
        <LabelList project={project} isProjectAdmin={isProjectAdmin} />
      )
    case 'members':
      return isProjectAdmin ? (
        <MemberList projectId={projectId} username={username} />
      ) : (
        <UnavailableSection
          title={t('react.members-unavailable', 'Members unavailable')}
          description={t(
            'react.project-administrators-can-manage-members',
            'Project administrators can manage members.',
          )}
        />
      )
    case 'comments':
      return isProjectAdmin ? (
        <CommentList projectId={projectId} username={username} />
      ) : (
        <UnavailableSection
          title={t('react.comments-unavailable', 'Comments unavailable')}
          description={t(
            'react.the-comments-list-is-available-to-project-administrators',
            'The comments list is available to project administrators.',
          )}
        />
      )
    case 'guideline':
      return isProjectAdmin ? (
        <Suspense fallback={<Loading>{t('react.loading-editor', 'Loading editor…')}</Loading>}>
          <GuidelineEditor key={projectId} project={project} />
        </Suspense>
      ) : (
        <UnavailableSection
          title={t('react.guideline-unavailable', 'Guideline unavailable')}
          description={t(
            'react.project-administrators-can-edit-the-guideline',
            'Project administrators can edit the guideline.',
          )}
        />
      )
    case 'metrics':
      return isProjectAdmin ? (
        <ProjectStatistics project={project} />
      ) : (
        <UnavailableSection
          title={t('react.statistics-unavailable', 'Statistics unavailable')}
          description={t(
            'react.statistics-are-available-to-project-administrators',
            'Statistics are available to project administrators.',
          )}
        />
      )
    case 'settings':
      return isProjectAdmin ? (
        <SettingsTabs key={projectId} project={project} />
      ) : (
        <UnavailableSection
          title={t('react.settings-unavailable', 'Settings unavailable')}
          description={t(
            'react.project-administrators-can-edit-project-settings',
            'Project administrators can edit project settings.',
          )}
        />
      )
    default: {
      if (section !== getAnnotationSection(project.project_type)) {
        return (
          <UnavailableSection title={t('react.annotation-unavailable', 'Annotation unavailable')} />
        )
      }
      const AnnotationPage = annotationPages[section]
      return (
        <Suspense
          fallback={
            <Loading>
              {t('react.loading-annotation-workspace', 'Loading annotation workspace…')}
            </Loading>
          }
        >
          <AnnotationPage key={projectId} project={project} username={username} />
        </Suspense>
      )
    }
  }
}
