import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import type { LabelEditorRoute } from '@/features/labels/types'
import { ProjectNavigation } from '@/features/projects/components/project-navigation'
import { useProjectDetails } from '@/features/projects/hooks/use-project-details'
import type { ProjectSection } from '@/features/projects/types'
import { ProjectSectionContent } from './project-section-content'

const sectionTitles = {
  dataset: ['dataset.dataset', 'Dataset'],
  'dataset/import': ['dataset.importDataset', 'Import dataset'],
  'dataset/edit': ['react.edit-dataset-text', 'Edit text'],
  'dataset/export': ['dataset.exportDataset', 'Export dataset'],
  labels: ['labels.labels', 'Labels'],
  members: ['members.members', 'Members'],
  comments: ['comments.comments', 'Comments'],
  guideline: ['guideline.guideline', 'Guideline'],
  metrics: ['statistics.statistics', 'Statistics'],
  settings: ['settings.title', 'Settings'],
  'text-classification': ['overview.projectTypes.0', 'Text classification'],
  'image-classification': ['overview.projectTypes.4', 'Image classification'],
  'image-captioning': ['overview.projectTypes.5', 'Image captioning'],
  'object-detection': ['overview.projectTypes.6', 'Object detection'],
  segmentation: ['overview.projectTypes.7', 'Segmentation'],
  'speech-to-text': ['overview.projectTypes.8', 'Speech to text'],
  'sequence-labeling': ['overview.projectTypes.1', 'Sequence labeling'],
  'intent-detection-and-slot-filling': [
    'overview.projectTypes.3',
    'Intent detection and slot filling',
  ],
  'sequence-to-sequence': ['overview.projectTypes.2', 'Sequence to sequence'],
} as const satisfies Record<Exclude<ProjectSection, 'home'>, readonly [string, string]>

const labelEditorTitles = { create: 'Create label', edit: 'Edit label', import: 'Import labels' }

export function ProjectWorkspace({
  projectId,
  section,
  labelEditor,
  exampleId,
  username,
  navigationId,
  navigationOpen,
}: {
  projectId: string
  section: ProjectSection
  labelEditor?: LabelEditorRoute
  exampleId?: string
  username: string
  navigationId: string
  navigationOpen: boolean
}) {
  const { t } = useTranslation()
  const { project, isProjectAdmin, isPending, hasError, isUnavailable, retry } =
    useProjectDetails(projectId)
  const projectName = project?.name

  useEffect(() => {
    if (!projectName) return
    const title = labelEditor
      ? labelEditorTitles[labelEditor.mode]
      : section === 'home'
        ? ''
        : t(...sectionTitles[section])
    document.title = title ? `${title} · ${projectName} | doccano` : `${projectName} | doccano`
  }, [labelEditor, section, projectName, t])

  if (isPending) {
    return (
      <p role="status" className="p-4 text-sm text-muted-foreground">
        {t('react.loading-project', 'Loading project…')}
      </p>
    )
  }

  if (hasError || !project) {
    return (
      <Card className="items-start px-6">
        <h1 className="text-xl font-semibold">
          {isUnavailable
            ? t('react.project-unavailable', 'Project unavailable')
            : t('react.could-not-load-project', 'Could not load project')}
        </h1>
        <p className="text-sm text-muted-foreground" role="alert">
          {isUnavailable
            ? t(
                'react.the-project-could-not-be-found-or-you-do-not-have-permission-to-view-it',
                'The project could not be found, or you do not have permission to view it.',
              )
            : t('react.try-loading-the-project-again', 'Try loading the project again.')}
        </p>
        <div className="flex flex-wrap gap-2">
          {!isUnavailable && (
            <Button onClick={() => void retry()}>{t('react.retry', 'Retry')}</Button>
          )}
          <Button asChild variant="outline">
            <a href="/projects/">{t('react.back-to-projects', 'Back to projects')}</a>
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <div
      className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${navigationOpen ? 'md:grid-cols-[14rem_minmax(0,1fr)]' : ''}`}
    >
      <div id={navigationId} hidden={!navigationOpen}>
        <ProjectNavigation project={project} isProjectAdmin={isProjectAdmin} section={section} />
      </div>
      <ProjectSectionContent
        project={project}
        section={section}
        labelEditor={labelEditor}
        exampleId={exampleId}
        username={username}
        isProjectAdmin={isProjectAdmin}
      />
    </div>
  )
}
