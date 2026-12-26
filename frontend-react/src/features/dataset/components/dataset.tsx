import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ServerPagination } from '@/components/ui/server-pagination'
import type { ProjectDetails } from '@/features/projects/types'
import { getAnnotationSection, supportsProjectLabels } from '@/features/projects/utils'
import { loadDatasetLabels } from '../api/dataset-api'
import { useDataset } from '../hooks/use-dataset'
import { useDatasetAdminActions } from '../hooks/use-dataset-admin-actions'
import type { ColumnId, DatasetRowData, Example } from '../types'
import { getDatasetAnnotationHref, getDatasetColumns, getDatasetKind } from '../utils'
import { DatasetActionsMenu } from './dataset-actions-menu'
import { DatasetAssignmentDialog } from './dataset-assignment-dialog'
import { DeleteDatasetDialog } from './delete-dataset-dialog'
import { DeleteSelectedExamplesDialog } from './delete-selected-examples-dialog'
import { ResetAssignmentsDialog } from './reset-assignments-dialog'
import { DatasetFilterMenu, DatasetViewMenu } from './dataset-menus'
import { DatasetTable } from './dataset-table'

export function Dataset({
  project,
  isProjectAdmin,
}: {
  project: ProjectDetails
  isProjectAdmin: boolean
}) {
  const { t } = useTranslation()
  const statuses = [
    { value: 'true', label: t('react.finished', 'Finished') },
    { value: 'false', label: t('react.in-progress', 'In progress') },
  ]
  const projectId = project.id
  const {
    annotationQuery,
    queryString,
    query,
    search,
    setSearch,
    examples,
    isLoading,
    changeQuery,
  } = useDataset(projectId)
  const [selection, setSelection] = useState<number[]>([])
  const [hiddenColumns, setHiddenColumns] = useState<ColumnId[]>([])
  const searchField = useRef<HTMLInputElement>(null)
  const admin = useDatasetAdminActions(projectId, isProjectAdmin, clearSelection)
  const { members, dialog } = admin
  const hasLabels = supportsProjectLabels(project.project_type)
  const labels = useQuery({
    queryKey: ['dataset-labels', projectId],
    queryFn: ({ signal }) =>
      loadDatasetLabels(projectId, project.project_type, Boolean(project.use_relation), signal),
    enabled: hasLabels,
  })
  const kind = getDatasetKind(project.project_type)
  const annotationSection = getAnnotationSection(project.project_type)
  const annotationPath = annotationSection
    ? `/projects/${projectId}/${annotationSection}/`
    : undefined
  const columns = getDatasetColumns(kind, isProjectAdmin, t)
  const visibleColumns = columns.filter(({ id }) => !hiddenColumns.includes(id))
  const busy = isLoading || admin.busy
  const data = examples.data
  const hasFilters = Boolean(query.q || query.confirmed || query.label)
  const selectedIds =
    data?.results.filter(({ id }) => selection.includes(id)).map(({ id }) => id) ?? []

  function clearSelection() {
    setSelection([])
  }

  function changeDatasetQuery(update: Parameters<typeof changeQuery>[0]) {
    clearSelection()
    changeQuery(update)
  }

  function makeRow(example: Example, index: number): DatasetRowData {
    return {
      example,
      annotationHref: getDatasetAnnotationHref(
        annotationPath,
        annotationQuery,
        query.offset + index + 1,
        example.id,
      ),
      editHref:
        isProjectAdmin && kind === 'text'
          ? `/projects/${projectId}/dataset/${example.id}/edit/?${queryString}`
          : undefined,
    }
  }

  const dialogProps = {
    busy: admin.busy,
    error: admin.dialogError,
    close: admin.closeDialog,
    restoreFocus: () => searchField.current?.focus(),
  }

  return (
    <section className="min-w-0">
      <h1 className="sr-only">{t('dataset.dataset', 'Dataset')}</h1>
      <Card className="min-w-0 gap-0 overflow-hidden py-0">
        {isProjectAdmin && (
          <div
            className="flex flex-wrap items-center gap-2 border-b p-4"
            role="group"
            aria-label={t('react.dataset-management', 'Dataset management')}
          >
            <DatasetActionsMenu
              projectId={projectId}
              canAssign={!busy && members.length > 0 && Boolean(data?.count)}
              canReset={!busy && Boolean(data)}
              canDeleteDataset={!busy && Boolean(data) && (Boolean(data?.count) || hasFilters)}
              dialogOpen={Boolean(dialog)}
              onAssign={() => admin.openDialog('assign')}
              onReset={() => admin.openDialog('reset')}
              onDeleteDataset={() => admin.openDialog('deleteAll')}
            />
            <Button
              variant="ghost"
              disabled={busy || !selectedIds.length}
              onClick={() => admin.openDialog('deleteSelected')}
            >
              <Trash2 aria-hidden="true" />
              {t('generic.delete', 'Delete')}
            </Button>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
          <div
            role="search"
            aria-label={t('dataset.dataset', 'Dataset')}
            className="flex min-w-0 flex-wrap items-center gap-2"
          >
            <Label htmlFor="dataset-search" className="sr-only">
              {t('react.search-dataset', 'Search dataset')}
            </Label>
            <Input
              ref={searchField}
              id="dataset-search"
              type="search"
              placeholder={t('react.filter-examples', 'Filter examples…')}
              className="h-8 w-44 sm:w-56"
              value={search}
              onChange={(event) => {
                clearSelection()
                setSearch(event.target.value)
              }}
            />
            <DatasetFilterMenu
              label={t('react.status', 'Status')}
              value={query.confirmed}
              options={statuses}
              onChange={(confirmed) => changeDatasetQuery({ confirmed })}
            />
            <DatasetFilterMenu
              label={t('labels.labelName', 'Label')}
              value={query.label}
              options={(labels.data ?? []).map((label) => ({ value: label, label }))}
              onChange={(label) => changeDatasetQuery({ label })}
              message={
                labels.isError
                  ? t('react.could-not-load-labels', 'Could not load labels.')
                  : labels.isFetching
                    ? t('react.loading-labels', 'Loading labels…')
                    : !labels.data?.length
                      ? t('react.no-labels-available', 'No labels available.')
                      : undefined
              }
            />
          </div>
          <div className="ml-auto flex flex-wrap justify-end gap-2">
            <DatasetViewMenu
              columns={columns}
              hidden={hiddenColumns}
              onToggle={(id, visible) =>
                setHiddenColumns((hidden) =>
                  visible ? hidden.filter((item) => item !== id) : [...hidden, id],
                )
              }
            />
          </div>
        </div>

        {admin.memberLoadError && (
          <div className="flex items-center gap-3 border-b px-4 py-2">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-project-members', 'Could not load project members.')}
            </p>
            <Button variant="ghost" onClick={admin.retryMembers}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        )}
        {admin.assignmentError && (
          <p role="alert" className="border-b px-4 py-3 text-sm text-destructive">
            {t('react.could-not-update-the-assignment', 'Could not update the assignment.')}
          </p>
        )}

        {isLoading || examples.isPending ? (
          <p role="status" className="p-4 text-sm text-muted-foreground">
            {t('react.loading-dataset', 'Loading dataset…')}
          </p>
        ) : examples.isError ? (
          <div className="flex items-center gap-3 p-4">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-the-dataset', 'Could not load the dataset.')}
            </p>
            <Button variant="outline" onClick={() => void examples.refetch()}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : (
          data && (
            <>
              {data.results.length > 0 ? (
                <DatasetTable
                  rows={data.results.map(makeRow)}
                  kind={kind}
                  busy={busy}
                  columns={visibleColumns}
                  ordering={query.ordering}
                  onSort={(ordering) => changeDatasetQuery({ ordering })}
                  management={
                    isProjectAdmin
                      ? {
                          members,
                          selection: selectedIds,
                          onSelectionChange: setSelection,
                          onAssignmentChange: admin.changeAssignment,
                        }
                      : undefined
                  }
                />
              ) : (
                <p className="p-4 text-sm text-muted-foreground">
                  {hasFilters
                    ? t('react.no-examples-match-your-filters', 'No examples match your filters.')
                    : t('react.no-examples-available', 'No examples available.')}
                </p>
              )}
              <ServerPagination
                label={t('dataset.dataset', 'Dataset')}
                emptyText={t('react.0-examples', '0 examples')}
                page={data}
                limit={query.limit}
                offset={query.offset}
                disabled={busy}
                changePage={changeDatasetQuery}
              />
            </>
          )
        )}
      </Card>
      {isProjectAdmin && (
        <>
          {dialog === 'deleteSelected' && (
            <DeleteSelectedExamplesDialog
              {...dialogProps}
              selectedCount={selectedIds.length}
              confirm={() => admin.deleteSelected(selectedIds)}
            />
          )}
          {dialog === 'deleteAll' && (
            <DeleteDatasetDialog {...dialogProps} confirm={admin.deleteAll} />
          )}
          {dialog === 'reset' && (
            <ResetAssignmentsDialog {...dialogProps} confirm={admin.resetAssignments} />
          )}
          {dialog === 'assign' && (
            <DatasetAssignmentDialog
              {...dialogProps}
              members={members}
              confirm={admin.confirmAssignment}
            />
          )}
        </>
      )}
    </section>
  )
}
