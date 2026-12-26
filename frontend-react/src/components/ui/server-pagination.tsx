import { useTranslation } from 'react-i18next'
import { Label } from './label'
import { PaginationButtons } from './pagination-buttons'
import { tablePageSizes } from '@/utils/pagination'

export function ServerPagination({
  label,
  emptyText,
  page,
  limit,
  offset,
  disabled,
  changePage,
}: {
  label: string
  emptyText: string
  page: { count: number; results: readonly unknown[] }
  limit: number
  offset: number
  disabled: boolean
  changePage: (params: { offset?: number; limit?: number }) => void
}) {
  const { t } = useTranslation()
  return (
    <nav
      aria-label={`${label} pagination`}
      className="flex flex-wrap items-center justify-end gap-3 border-t px-4 py-3"
    >
      <Label htmlFor={`${label.toLowerCase()}-page-size`}>
        {t('react.rows-per-page', 'Rows per page')}
      </Label>
      <select
        id={`${label.toLowerCase()}-page-size`}
        value={limit}
        disabled={disabled}
        onChange={(event) => changePage({ limit: Number(event.target.value) })}
        className="h-9 rounded-md border border-input bg-card px-2 text-sm"
      >
        {tablePageSizes.map((size) => (
          <option key={size} value={size}>
            {size}
          </option>
        ))}
      </select>
      <p className="text-sm text-muted-foreground">
        {page.results.length > 0
          ? t('dataset.pageText', {
              defaultValue: '{0}–{1} of {2}',
              0: offset + 1,
              1: offset + page.results.length,
              2: page.count,
            })
          : emptyText}
      </p>
      <PaginationButtons
        count={page.count}
        limit={limit}
        offset={offset}
        disabled={disabled}
        changeOffset={(offset) => changePage({ offset })}
      />
    </nav>
  )
}
