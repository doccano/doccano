import { CirclePlus, SlidersHorizontal } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuCheckboxItem,
} from '@/components/ui/dropdown-menu'
import { Button } from '@/components/ui/button'
import type { ColumnId, DatasetColumn } from '../types'

export const datasetMenu =
  'max-h-[min(22rem,var(--radix-dropdown-menu-content-available-height))] min-w-40 max-w-72'

type MenuOption = { value: string; label: string }

export function DatasetFilterMenu({
  label,
  value,
  options,
  onChange,
  message,
}: {
  label: string
  value: string
  options: MenuOption[]
  onChange: (value: string) => void
  message?: string
}) {
  const { t } = useTranslation()
  const selection = value && (options.find((option) => option.value === value)?.label ?? value)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="max-w-full border-dashed">
          <CirclePlus aria-hidden="true" />
          {label}
          {selection && (
            <span className="max-w-28 truncate border-l pl-2 text-muted-foreground">
              {selection}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="start" className={datasetMenu}>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {[{ value: '', label: t('generic.all', 'All') }, ...options].map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              <span className="wrap-anywhere">{option.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {message && <p className="px-2 py-1 text-xs text-muted-foreground">{message}</p>}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function DatasetViewMenu({
  columns,
  hidden,
  onToggle,
}: {
  columns: DatasetColumn[]
  hidden: ColumnId[]
  onToggle: (id: ColumnId, visible: boolean) => void
}) {
  const { t } = useTranslation()
  const visibleCount = columns.filter(({ id }) => !hidden.includes(id)).length
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button type="button" variant="outline" size="sm">
          <SlidersHorizontal aria-hidden="true" />
          {t('comments.commentView', 'View')}
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className={datasetMenu}>
        <DropdownMenuLabel>{t('react.visible-columns', 'Visible columns')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {columns.map(({ id, label }) => {
          const visible = !hidden.includes(id)
          return (
            <DropdownMenuCheckboxItem
              key={id}
              checked={visible}
              disabled={visible && visibleCount === 1}
              onCheckedChange={(checked) => onToggle(id, checked)}
              onSelect={(event) => event.preventDefault()}
            >
              {label}
            </DropdownMenuCheckboxItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
