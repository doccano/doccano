import { datasetQueryKey } from '@/features/dataset/api/dataset-api'
import { useTranslation } from 'react-i18next'
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Button } from '@/components/ui/button'
import { VAnnotator } from './v-annotator/v-annotator'
import {
  changeAnnotation,
  changeSequence,
  loadCategories,
  loadRelations,
  loadSpans,
} from '../api/annotation-api'
import { annotationQueryOptions } from '../api/annotation-queries'
import type { AnnotationChange, SequenceChange } from '../types'
import { loadProjectLabels, projectLabelsKey } from '@/features/labels/api/labels-api'
import type { ProjectDetails } from '@/features/projects/types'
import { IntentLabels } from './intent-labels'
import { AnnotationWorkspace } from './annotation-workspace'
import { useAutoLabeling } from '../hooks/use-auto-labeling'
import { ResetAnnotationButton } from './reset-annotation-button'
import { useAnnotationDocuments } from '../hooks/use-annotation-documents'

type Change =
  | SequenceChange
  | { action: 'confirm' | 'clear-all' }
  | { action: 'intent'; change: AnnotationChange }

export default function SpanAnnotationPage({
  project,
  username,
}: {
  project: ProjectDetails
  username: string
}) {
  const { t } = useTranslation()
  const intent = project.project_type === 'IntentDetectionAndSlotFilling'
  const relationEnabled = !intent && Boolean(project.use_relation)
  const entity = intent ? 'slot' : 'span'
  const spanOptions = (id: number | undefined) =>
    annotationQueryOptions('spans', project.id, id, loadSpans)
  const relationOptions = (id: number | undefined) =>
    annotationQueryOptions('relations', project.id, id, loadRelations)
  const categoryOptions = (id: number | undefined) =>
    annotationQueryOptions('categories', project.id, id, loadCategories)
  const workspace = useAnnotationDocuments(project.id, (client, id) =>
    Promise.all([
      client.fetchQuery(spanOptions(id)),
      ...(relationEnabled ? [client.fetchQuery(relationOptions(id))] : []),
      ...(intent ? [client.fetchQuery(categoryOptions(id))] : []),
    ]),
  )
  const client = useQueryClient()
  const example = workspace.example
  const id = example?.id
  const labels = useQuery({
    queryKey: [...projectLabelsKey(project.id), 'span'],
    queryFn: ({ signal }) => loadProjectLabels(project.id, 'span', signal),
  })
  const relationLabels = useQuery({
    queryKey: [...projectLabelsKey(project.id), 'relation'],
    queryFn: relationEnabled
      ? ({ signal }) => loadProjectLabels(project.id, 'relation', signal)
      : skipToken,
  })
  const spans = useQuery({
    ...spanOptions(id),
    staleTime: workspace.annotationStaleTime,
  })
  const relations = useQuery({
    ...relationOptions(relationEnabled ? id : undefined),
    staleTime: workspace.annotationStaleTime,
  })
  const intentLabels = useQuery({
    queryKey: [...projectLabelsKey(project.id), 'category'],
    queryFn: intent ? ({ signal }) => loadProjectLabels(project.id, 'category', signal) : skipToken,
  })
  const categories = useQuery({
    ...categoryOptions(intent ? id : undefined),
    staleTime: workspace.annotationStaleTime,
  })
  const mutation = useMutation({
    mutationFn: async ({ id, change }: { id: number; change: Change }) => {
      switch (change.action) {
        case 'confirm':
          return changeAnnotation(project.id, id, { action: 'confirm' })
        case 'intent':
          return changeAnnotation(project.id, id, change.change)
        case 'clear-all':
          await changeAnnotation(project.id, id, { action: 'clear' })
          return changeSequence(project.id, id, { kind: 'spans', action: 'clear' })
        default:
          return changeSequence(project.id, id, change)
      }
    },
    onSettled: async (_, __, { id, change }) => {
      if (change.action === 'confirm') await workspace.refreshConfirmation()
      else {
        const refresh = []
        if (change.action === 'intent' || change.action === 'clear-all') {
          refresh.push(client.invalidateQueries({ queryKey: ['categories', project.id, id] }))
        }
        if (change.action !== 'intent') {
          refresh.push(client.invalidateQueries({ queryKey: ['spans', project.id, id] }))
          if (relationEnabled)
            refresh.push(client.invalidateQueries({ queryKey: ['relations', project.id, id] }))
        }
        await Promise.all(refresh)
      }
      await Promise.all([
        client.invalidateQueries({ queryKey: datasetQueryKey(project.id) }),
        client.invalidateQueries({ queryKey: ['project-metrics', project.id] }),
      ])
    },
  })
  const autoLabeling = useAutoLabeling(workspace, project.project_type, mutation.isPending)
  const busy = workspace.navigation.isPending || mutation.isPending || autoLabeling.busy

  return (
    <AnnotationWorkspace
      username={username}
      guideline={project.guideline}
      workspace={workspace}
      autoLabeling={autoLabeling}
      busy={busy}
      error={mutation.error?.message}
      onNavigate={mutation.reset}
      onConfirm={() => {
        if (id !== undefined) mutation.mutate({ id, change: { action: 'confirm' } })
      }}
      actions={
        <ResetAnnotationButton
          label={
            intent
              ? t('react.clear-annotations', 'Clear annotations')
              : t('react.clear-spans', 'Clear spans')
          }
          disabled={
            busy ||
            spans.isError ||
            (intent && (categories.isError || !categories.data)) ||
            !(spans.data?.length || categories.data?.length)
          }
          onConfirm={async () => {
            if (id !== undefined)
              await mutation.mutateAsync({
                id,
                change: intent ? { action: 'clear-all' } : { kind: 'spans', action: 'clear' },
              })
          }}
        />
      }
      annotations={
        intent &&
        id !== undefined &&
        (intentLabels.isError || categories.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-intents', 'Could not load intents.')}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void intentLabels.refetch()
                void categories.refetch()
              }}
            >
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : intentLabels.data && categories.data ? (
          <IntentLabels
            labels={intentLabels.data}
            categories={categories.data}
            busy={busy}
            change={(change) => mutation.mutate({ id, change: { action: 'intent', change } })}
          />
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            {t('react.loading-intents', 'Loading intents…')}
          </p>
        ))
      }
      preview={
        labels.isError || spans.isError ? (
          <div className="flex flex-wrap items-center gap-3 p-4">
            <p role="alert" className="text-sm text-destructive">
              {t('react.load-spans-error', {
                defaultValue: 'Could not load {entity}s or labels.',
                entity: t(`react.${entity}`, entity),
              })}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void labels.refetch()
                void spans.refetch()
              }}
            >
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : example && labels.data && spans.data ? (
          <>
            <VAnnotator
              key={example.id}
              text={example.text ?? ''}
              entityLabels={labels.data}
              entities={spans.data}
              entityName={entity}
              graphemeMode={Boolean(project.grapheme_mode)}
              allowOverlapping={Boolean(project.allow_overlapping)}
              busy={busy}
              relationEnabled={relationEnabled}
              relations={relations.data}
              relationLabels={relationLabels.data}
              onEdit={(change) => mutation.mutateAsync({ id: example.id, change })}
            />
            {(relations.isError || relationLabels.isError) && (
              <div className="flex flex-wrap items-center gap-3 px-4 pb-4">
                <p role="alert" className="text-sm text-destructive">
                  {t(
                    'react.could-not-load-relations-or-relation-labels',
                    'Could not load relations or relation labels.',
                  )}
                </p>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void relations.refetch()
                    void relationLabels.refetch()
                  }}
                >
                  {t('react.retry', 'Retry')}
                </Button>
              </div>
            )}
          </>
        ) : (
          <p role="status" className="p-4 text-sm text-muted-foreground">
            {t('react.loading-spans', {
              defaultValue: 'Loading {entity}s and labels…',
              entity: t(`react.${entity}`, entity),
            })}
          </p>
        )
      }
    />
  )
}
