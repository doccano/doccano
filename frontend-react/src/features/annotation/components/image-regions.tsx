import { Redo2, Undo2 } from 'lucide-react'
import { datasetQueryKey } from '@/features/dataset/api/dataset-api'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { changeAnnotation, loadImageRegions } from '../api/annotation-api'
import { annotationQueryOptions } from '../api/annotation-queries'
import { loadProjectLabels, projectLabelsKey } from '@/features/labels/api/labels-api'
import type { ProjectDetails } from '@/features/projects/types'
import { AnnotationWorkspace } from './annotation-workspace'
import { AnnotationMediaLayout } from './annotation-media-layout'
import { AnnotationMetadataPanel } from './annotation-metadata-panel'
import { ResetAnnotationButton } from './reset-annotation-button'
import { ImageRegionEditor, type RegionPanel } from './image-region-editor'
import type { RegionAppearance } from '../types'
import { defaultImageTone } from '../utils'
import { useAnnotationDocuments } from '../hooks/use-annotation-documents'
import { useImageRegionEdits } from '../hooks/use-image-region-edits'

export default function ImageRegions({
  project,
  username,
}: {
  project: ProjectDetails
  username: string
}) {
  const { t } = useTranslation()
  const segmentation = project.project_type === 'Segmentation'
  const kind = segmentation ? 'segments' : 'bboxes'
  const plural = segmentation ? 'polygons' : 'boxes'
  const regionOptions = (id: number | undefined) =>
    annotationQueryOptions(kind, project.id, id, (projectId, exampleId, signal) =>
      loadImageRegions(projectId, exampleId, kind, signal),
    )
  const workspace = useAnnotationDocuments(project.id, (client, id) =>
    client.fetchQuery(regionOptions(id)),
  )
  const [showBoxes, setShowBoxes] = useState(true)
  const [appearance, setAppearance] = useState<RegionAppearance>({
    names: true,
    opacity: 15,
    stroke: 2,
    ...defaultImageTone,
  })
  const [openRegionPanels, setOpenRegionPanels] = useState<Record<RegionPanel, boolean>>({
    display: false,
    labels: true,
    boxes: true,
    image: false,
    metadata: false,
  })
  const client = useQueryClient()
  const example = workspace.example
  const exampleId = example?.id
  const labels = useQuery({
    queryKey: [...projectLabelsKey(project.id), 'category'],
    queryFn: ({ signal }) => loadProjectLabels(project.id, 'category', signal),
  })
  const regions = useQuery({
    ...regionOptions(exampleId),
    staleTime: workspace.annotationStaleTime,
  })
  const mutation = useMutation({
    mutationFn: (id: number) => changeAnnotation(project.id, id, { action: 'confirm' }),
    onSettled: async () => {
      await workspace.refreshConfirmation()
      await Promise.all([
        client.invalidateQueries({ queryKey: datasetQueryKey(project.id) }),
        client.invalidateQueries({ queryKey: ['project-metrics', project.id] }),
      ])
    },
  })
  const regionEdits = useImageRegionEdits(project.id, exampleId, username, kind)
  const busy =
    workspace.navigation.isPending || mutation.isPending || regionEdits.mutation.isPending
  const loadFailed = labels.isLoadingError || regions.isLoadingError

  const historyReady = Boolean(labels.data && regions.data)
  const undoLabel = t('react.box-undo', 'Undo')
  const redoLabel = t('react.box-redo', 'Redo')

  function toggleRegionPanel(panel: RegionPanel, open: boolean) {
    setOpenRegionPanels((current) =>
      current[panel] === open ? current : { ...current, [panel]: open },
    )
  }

  const metadataPanel = example && Object.keys(example.meta ?? {}).length > 0 && (
    <AnnotationMetadataPanel
      meta={example.meta}
      open={openRegionPanels.metadata}
      onToggle={(open) => toggleRegionPanel('metadata', open)}
    />
  )

  return (
    <AnnotationWorkspace
      username={username}
      media="image"
      showMediaSidebar={false}
      showSearch={false}
      clipContent
      guideline={project.guideline}
      workspace={workspace}
      busy={busy}
      error={regionEdits.mutation.error?.message ?? mutation.error?.message}
      onNavigate={() => {
        mutation.reset()
        regionEdits.mutation.reset()
      }}
      onConfirm={() => {
        if (example) mutation.mutate(example.id)
      }}
      afterConfirmation={
        <>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={undoLabel}
            title={undoLabel}
            aria-keyshortcuts="Control+Z Meta+Z"
            disabled={!historyReady || busy || !regionEdits.canUndo}
            onClick={() => void regionEdits.undo().catch(() => {})}
          >
            <Undo2 aria-hidden="true" />
          </Button>
          <Button
            type="button"
            size="icon-sm"
            variant="ghost"
            aria-label={redoLabel}
            title={redoLabel}
            aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y"
            disabled={!historyReady || busy || !regionEdits.canRedo}
            onClick={() => void regionEdits.redo().catch(() => {})}
          >
            <Redo2 aria-hidden="true" />
          </Button>
        </>
      }
      actions={
        <ResetAnnotationButton
          label={t('react.clear-regions', {
            defaultValue: 'Clear {regions}',
            regions: t(`react.${plural}`, plural),
          })}
          disabled={
            busy ||
            regions.isError ||
            !regions.data?.length ||
            regions.data.some((region) => regionEdits.locked.has(region.uuid))
          }
          onConfirm={async () => {
            if (regions.data) {
              await regionEdits.edit(regions.data.map(({ uuid }) => ({ action: 'remove', uuid })))
            }
          }}
        />
      }
      preview={
        !loadFailed && example && labels.data && regions.data ? (
          <ImageRegionEditor
            key={example.id}
            example={example}
            labels={labels.data}
            segmentation={segmentation}
            boxes={regions.data}
            edits={regionEdits}
            busy={busy}
            openPanels={openRegionPanels}
            showBoxes={showBoxes}
            setShowBoxes={setShowBoxes}
            appearance={appearance}
            setAppearance={setAppearance}
            onPanelToggle={toggleRegionPanel}
            metadataPanel={metadataPanel}
          />
        ) : (
          <AnnotationMediaLayout sidebar={metadataPanel}>
            {loadFailed ? (
              <div className="flex flex-wrap items-center gap-3 p-4">
                <p role="alert" className="text-sm text-destructive">
                  {t('react.load-regions-error', {
                    defaultValue: 'Could not load {regions} or labels.',
                    regions: t(`react.${plural}`, plural),
                  })}
                </p>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    void labels.refetch()
                    void regions.refetch()
                  }}
                >
                  {t('react.retry', 'Retry')}
                </Button>
              </div>
            ) : (
              <p role="status" className="p-4 text-sm text-muted-foreground">
                {t('react.loading-regions', {
                  defaultValue: 'Loading {regions} and labels…',
                  regions: t(`react.${plural}`, plural),
                })}
              </p>
            )}
          </AnnotationMediaLayout>
        )
      }
    />
  )
}
