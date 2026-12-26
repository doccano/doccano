import { useTranslation } from 'react-i18next'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import type { Member } from '@/features/members/types'
import type { AssignmentChange, DatasetColumn, DatasetKind, DatasetRowData } from '../types'
import { datasetMenu } from './dataset-menus'
import { DatasetRow } from './dataset-row'

export function DatasetTable({
  rows,
  kind,
  columns,
  ordering,
  onSort,
  busy,
  management,
}: {
  rows: DatasetRowData[]
  kind: DatasetKind
  columns: DatasetColumn[]
  ordering: string
  onSort: (ordering: string) => void
  busy: boolean
  management?: {
    members: Member[]
    selection: number[]
    onSelectionChange: (ids: number[]) => void
    onAssignmentChange: (change: AssignmentChange) => void
  }
}) {
  const { t } = useTranslation()
  const showFilename = columns.some(({ id }) => id === 'filename')
  const selection = management?.selection ?? []
  const selectedIds = new Set(selection)
  const allSelected = rows.every(({ example }) => selectedIds.has(example.id))

  return (
    <div className="overflow-x-auto">
      <table
        aria-label={t('react.dataset-examples', 'Dataset examples')}
        className="w-full text-left text-sm"
      >
        <thead className="bg-muted">
          <tr>
            {management && (
              <th scope="col" className="px-4 py-3">
                <input
                  type="checkbox"
                  aria-label={t(
                    'react.select-all-examples-on-this-page',
                    'Select all examples on this page',
                  )}
                  className="size-4 accent-primary"
                  disabled={busy}
                  checked={allSelected}
                  ref={(checkbox) => {
                    if (checkbox) checkbox.indeterminate = !allSelected && selection.length > 0
                  }}
                  onChange={(event) =>
                    management.onSelectionChange(
                      event.target.checked ? rows.map(({ example }) => example.id) : [],
                    )
                  }
                />
              </th>
            )}
            {columns.map((column) => (
              <ColumnHeader key={column.id} column={column} ordering={ordering} onSort={onSort} />
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const id = row.example.id
            return (
              <DatasetRow
                key={id}
                row={row}
                kind={kind}
                columns={columns}
                showFilename={showFilename}
                busy={busy}
                management={
                  management && {
                    members: management.members,
                    selected: selectedIds.has(id),
                    onSelect: (selected) =>
                      management.onSelectionChange(
                        selected ? [...selection, id] : selection.filter((item) => item !== id),
                      ),
                    onAssignmentChange: management.onAssignmentChange,
                  }
                }
              />
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

function ColumnHeader({
  column,
  ordering,
  onSort,
}: {
  column: DatasetColumn
  ordering: string
  onSort: (ordering: string) => void
}) {
  const { t } = useTranslation()
  const { label, sortField } = column
  if (!sortField)
    return (
      <th scope="col" className="px-4 py-3 font-semibold">
        {label}
      </th>
    )

  const direction =
    ordering === sortField ? 'ascending' : ordering === '-' + sortField ? 'descending' : undefined
  return (
    <th scope="col" aria-sort={direction} className="px-4 py-2">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="-ml-2"
            aria-label={t('react.sort-by-column', {
              defaultValue: 'Sort by {column}',
              column: label,
            })}
          >
            {label}
            <span aria-hidden="true">
              {direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'}
            </span>
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className={datasetMenu}>
          <DropdownMenuRadioGroup value={direction ? ordering : ''} onValueChange={onSort}>
            <DropdownMenuRadioItem value={sortField}>
              {t('react.ascending', '↑ Ascending')}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value={'-' + sortField}>
              {t('react.descending', '↓ Descending')}
            </DropdownMenuRadioItem>
            {direction && (
              <DropdownMenuRadioItem value="">
                {t('react.clear-sort', 'Clear sort')}
              </DropdownMenuRadioItem>
            )}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </th>
  )
}
