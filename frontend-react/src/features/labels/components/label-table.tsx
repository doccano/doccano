import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { ProjectLabel } from '../types'

import { labelColumns, labelShortcut } from '../utils'
import type { LabelSort, LabelSortField } from '../utils'

type LabelTableProps = {
  labels: ProjectLabel[]
  canManage: boolean
  busy: boolean
  selected: number[]
  setSelected: (ids: number[]) => void
  sort: LabelSort
  onSort: (field: LabelSortField) => void
  editHref: (id: number) => string
}

export function LabelTable({
  labels,
  canManage,
  busy,
  selected,
  setSelected,
  sort,
  onSort,
  editHref,
}: LabelTableProps) {
  const { t } = useTranslation()
  const editLabel = t('generic.edit', 'Edit')
  const pageIds = labels.map(({ id }) => id)
  const pageSelection = pageIds.filter((id) => selected.includes(id))
  const allSelected = pageSelection.length === labels.length

  return (
    <div className="overflow-x-auto">
      <table aria-label={t('labels.labels', 'Labels')} className="w-full text-left text-sm">
        <thead className="bg-muted">
          <tr>
            {canManage && (
              <th scope="col" className="w-12 px-4 py-3">
                <input
                  type="checkbox"
                  aria-label={t(
                    'react.select-all-labels-on-this-page',
                    'Select all labels on this page',
                  )}
                  className="size-4 accent-primary"
                  checked={allSelected}
                  disabled={busy}
                  ref={(input) => {
                    if (input) input.indeterminate = !allSelected && pageSelection.length > 0
                  }}
                  onChange={(event) =>
                    setSelected(
                      event.target.checked
                        ? [...new Set([...selected, ...pageIds])]
                        : selected.filter((id) => !pageIds.includes(id)),
                    )
                  }
                />
              </th>
            )}
            {labelColumns.map(({ field, label: [message, defaultValue] }) => {
              const direction =
                sort.field === field ? (sort.descending ? 'descending' : 'ascending') : undefined
              return (
                <th key={field} scope="col" aria-sort={direction} className="px-4 py-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="-ml-2"
                    onClick={() => onSort(field)}
                  >
                    {t(message, { defaultValue })}
                    <span aria-hidden="true">
                      {direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'}
                    </span>
                  </Button>
                </th>
              )
            })}
            {canManage && (
              <th scope="col" className="px-4 py-3 font-semibold">
                {t('dataset.actions', 'Actions')}
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {labels.map((label) => (
            <tr key={label.id} className="border-t hover:bg-muted/40">
              {canManage && (
                <td className="px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label={`Select ${label.text}`}
                    className="size-4 accent-primary"
                    disabled={busy}
                    checked={selected.includes(label.id)}
                    onChange={(event) =>
                      setSelected(
                        event.target.checked
                          ? [...selected, label.id]
                          : selected.filter((id) => id !== label.id),
                      )
                    }
                  />
                </td>
              )}
              <th scope="row" className="px-4 py-3 font-medium wrap-anywhere">
                {label.text}
              </th>
              <td className="px-4 py-3 whitespace-nowrap">{labelShortcut(label) || '—'}</td>
              <td className="px-4 py-3">
                <span className="inline-flex items-center gap-2 font-mono text-xs">
                  <span
                    className="size-4 shrink-0 rounded border"
                    style={{ backgroundColor: label.background_color }}
                    aria-hidden="true"
                  />
                  {label.background_color}
                </span>
              </td>
              {canManage && (
                <td className="px-4 py-3">
                  <Button asChild variant="ghost" size="icon-sm">
                    <a
                      href={editHref(label.id)}
                      title={editLabel}
                      aria-label={`${editLabel}: ${label.text}`}
                    >
                      <Pencil aria-hidden="true" />
                    </a>
                  </Button>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
