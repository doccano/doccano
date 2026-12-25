import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from './button'

type PaginationButtonsProps = {
  count: number
  limit: number
  offset: number
  disabled?: boolean
} & (
  | { pageHref: (offset: number) => string; changeOffset?: never }
  | { changeOffset: (offset: number) => void; pageHref?: never }
)

export function PaginationButtons({
  count,
  limit,
  offset,
  disabled,
  pageHref,
  changeOffset,
}: PaginationButtonsProps) {
  const { t } = useTranslation()
  const lastOffset = Math.floor(Math.max(0, count - 1) / limit) * limit
  const hasPrevious = count > 0 && offset > 0
  const actions = [
    {
      label: t('react.first-page', 'First page'),
      icon: ChevronFirst,
      target: 0,
      enabled: hasPrevious,
    },
    {
      label: t('react.previous', 'Previous'),
      icon: ChevronLeft,
      target: Math.max(0, offset - limit),
      enabled: hasPrevious,
    },
    {
      label: t('react.next', 'Next'),
      icon: ChevronRight,
      target: offset + limit,
      enabled: offset + limit < count,
    },
    {
      label: t('react.last-page', 'Last page'),
      icon: ChevronLast,
      target: lastOffset,
      enabled: offset < lastOffset,
    },
  ]

  return (
    <div className="flex shrink-0 items-center gap-1">
      {actions.map(({ label, icon: Icon, target, enabled }) => {
        const isDisabled = disabled || !enabled
        const props = {
          variant: 'ghost',
          size: 'icon-sm',
          title: label,
          'aria-label': label,
        } as const
        const icon = <Icon aria-hidden="true" strokeWidth={2.5} className="rtl:rotate-180" />

        return pageHref && !isDisabled ? (
          <Button key={label} {...props} asChild>
            <a href={pageHref(target)}>{icon}</a>
          </Button>
        ) : (
          <Button
            key={label}
            {...props}
            type="button"
            disabled={isDisabled}
            onClick={() => changeOffset?.(target)}
          >
            {icon}
          </Button>
        )
      })}
    </div>
  )
}
