import { useTranslation } from 'react-i18next'
import { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PaginationButtons } from '@/components/ui/pagination-buttons'
import type { LabelKind } from '@/features/projects/types'
import { useLabelList } from '../hooks/use-label-list'
import { labelPageUrl } from '../utils'
import { LabelActionsMenu } from './label-actions-menu'
import { LabelDeleteDialog } from './label-delete-dialog'
import { LabelTable } from './label-table'

export function LabelKindList({
  projectId,
  kind,
  canManage,
}: {
  projectId: number
  kind: LabelKind
  canManage: boolean
}) {
  const { t } = useTranslation()
  const searchInput = useRef<HTMLInputElement>(null)
  const list = useLabelList(projectId, kind)
  const { labels, rows, busy, pagination } = list
  const { offset, limit, count } = pagination

  return (
    <Card className="min-w-0 gap-0 overflow-hidden py-0">
      <div
        className="flex flex-wrap items-center gap-2 border-b p-4"
        role="group"
        aria-label={t('react.label-management', 'Label management')}
      >
        <LabelActionsMenu
          projectId={projectId}
          kind={kind}
          canManage={canManage}
          labels={list.allLabels}
          busy={busy}
        />
        {canManage && (
          <LabelDeleteDialog
            projectId={projectId}
            kind={kind}
            selected={list.selected}
            busy={busy}
            onDeleted={list.clearSelection}
            restoreFocus={() => searchInput.current?.focus()}
          />
        )}
      </div>
      <div role="search" aria-label={t('labels.labels', 'Labels')} className="border-b p-4">
        <Label htmlFor="label-search" className="sr-only">
          {t('react.search-labels', 'Search labels')}
        </Label>
        <Input
          ref={searchInput}
          id="label-search"
          type="search"
          placeholder={t('react.filter-labels', 'Filter labels…')}
          className="w-56 max-w-full"
          value={list.search}
          onChange={(event) => list.changeSearch(event.target.value)}
        />
      </div>
      {labels.isPending ? (
        <p role="status" className="p-4 text-sm text-muted-foreground">
          {t('react.loading-labels', 'Loading labels…')}
        </p>
      ) : labels.isError ? (
        <div className="flex items-center gap-3 p-4">
          <p role="alert" className="text-sm text-destructive">
            {t('react.could-not-load-labels', 'Could not load labels.')}
          </p>
          <Button variant="outline" onClick={() => void labels.refetch()}>
            {t('react.retry', 'Retry')}
          </Button>
        </div>
      ) : (
        <>
          {rows.length ? (
            <LabelTable
              labels={rows}
              canManage={canManage}
              busy={busy}
              selected={list.selection}
              setSelected={list.setSelection}
              editHref={(id) => labelPageUrl(projectId, kind, `${id}/edit/`)}
              sort={list.sort}
              onSort={list.changeSort}
            />
          ) : (
            <p className="p-4 text-sm text-muted-foreground">
              {list.hasSearch
                ? t('react.no-labels-match-your-search', 'No labels match your search.')
                : t('react.no-labels-available', 'No labels available.')}
            </p>
          )}
          <nav
            aria-label={t('react.label-pagination', 'Label pagination')}
            className="flex flex-wrap items-center justify-end gap-3 border-t px-4 py-3"
          >
            <Label htmlFor="label-page-size">{t('react.rows-per-page', 'Rows per page')}</Label>
            <select
              id="label-page-size"
              value={limit}
              className="h-9 rounded-md border border-input bg-card px-2 text-sm"
              onChange={(event) => list.changeLimit(Number(event.target.value))}
            >
              {[10, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
            <p className="text-sm text-muted-foreground">
              {rows.length
                ? `${offset + 1}–${offset + rows.length} of ${count}`
                : t('react.0-labels', '0 labels')}
            </p>
            <PaginationButtons {...pagination} />
          </nav>
        </>
      )}
    </Card>
  )
}
