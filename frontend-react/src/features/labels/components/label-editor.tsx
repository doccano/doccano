import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { loadProjectLabels, projectLabelsKey } from '../api/labels-api'
import { getProjectLabelKinds } from '@/features/projects/utils'
import type { LabelEditorRoute } from '../types'
import type { LabelKind } from '@/features/projects/types'
import type { ProjectDetails } from '@/features/projects/types'
import { labelPageUrl } from '../utils'
import { LabelForm } from './label-form'
import { LabelImportForm } from './label-import-form'

export function LabelEditor({
  project,
  isProjectAdmin,
  route,
}: {
  project: ProjectDetails
  isProjectAdmin: boolean
  route: LabelEditorRoute
}) {
  const { t } = useTranslation()
  const kinds = getProjectLabelKinds(project.project_type, project.use_relation)
  const requested = new URLSearchParams(window.location.search).get('type')
  const kind = requested === null ? kinds[0] : kinds.find((item) => item === requested)
  const canUse =
    isProjectAdmin || (route.mode === 'create' && project.allow_member_to_create_label_type)

  if (!kind || !canUse) {
    return (
      <Card className="items-start px-6">
        <h1 className="text-xl font-semibold">
          {t('react.label-editor-unavailable', 'Label editor unavailable')}
        </h1>
        <p className="text-sm text-muted-foreground">
          {t(
            'react.this-label-type-or-operation-is-unavailable-for-your-project-or-role',
            'This label type or operation is unavailable for your project or role.',
          )}
        </p>
        <Button asChild variant="outline">
          <a href={`/projects/${project.id}/`}>{t('react.back-to-project', 'Back to project')}</a>
        </Button>
      </Card>
    )
  }

  if (route.mode === 'import') return <LabelImportForm projectId={project.id} kind={kind} />

  return <LabelEditorContent projectId={project.id} kind={kind} route={route} />
}

function LabelEditorContent({
  projectId,
  kind,
  route,
}: {
  projectId: number
  kind: LabelKind
  route: LabelEditorRoute
}) {
  const { t } = useTranslation()
  const labels = useQuery({
    queryKey: [...projectLabelsKey(projectId), kind],
    queryFn: ({ signal }) => loadProjectLabels(projectId, kind, signal),
  })
  const label =
    route.mode === 'edit' ? labels.data?.find(({ id }) => id === Number(route.labelId)) : undefined

  if (labels.isPending)
    return (
      <p role="status" className="p-4 text-sm text-muted-foreground">
        {t('react.loading-labels', 'Loading labels…')}
      </p>
    )
  if (labels.isError || (route.mode === 'edit' && !label)) {
    return (
      <Card className="items-start px-6">
        <h1 className="text-xl font-semibold">
          {labels.isError
            ? t('react.could-not-load-labels', 'Could not load labels')
            : t('react.label-unavailable', 'Label unavailable')}
        </h1>
        <div className="flex flex-wrap gap-2">
          {labels.isError && (
            <Button onClick={() => void labels.refetch()}>{t('react.retry', 'Retry')}</Button>
          )}
          <Button asChild variant="outline">
            <a href={labelPageUrl(projectId, kind)}>
              {t('react.back-to-labels', 'Back to labels')}
            </a>
          </Button>
        </div>
      </Card>
    )
  }

  return <LabelForm projectId={projectId} kind={kind} label={label} labels={labels.data ?? []} />
}
