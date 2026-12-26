import { ChevronFirst, ChevronLast, ChevronLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Popover, PopoverTrigger, PopoverContent } from '@/components/ui/popover'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export function AnnotationNavigation({
  page,
  total,
  disabled,
  onMove,
}: {
  page: number
  total: number | undefined
  disabled: boolean
  onMove: (page: number) => void
}) {
  const { t } = useTranslation()
  const [jumpOpen, setJumpOpen] = useState(false)
  const [jumpPage, setJumpPage] = useState('')

  return (
    <nav
      aria-label={t('react.annotation-navigation', 'Annotation navigation')}
      className="ml-auto flex shrink-0 items-center gap-1"
    >
      <Popover
        open={jumpOpen}
        onOpenChange={(open) => {
          if (open) setJumpPage(String(page))
          setJumpOpen(open)
        }}
      >
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="tabular-nums"
            title={t('react.jump-to-item', 'Jump to item')}
            disabled={disabled}
          >
            <span aria-live="polite">
              {total === undefined
                ? '…'
                : t('react.annotation-position', {
                    defaultValue: '{page} of {total}',
                    page: total ? page : 0,
                    total,
                  })}
            </span>
          </Button>
        </PopoverTrigger>

        <PopoverContent
          align="end"
          sideOffset={6}
          aria-label={t('react.jump-to-item', 'Jump to item')}
          className="w-56 p-3"
        >
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              const target = Number(jumpPage)
              if (
                disabled ||
                !total ||
                !Number.isSafeInteger(target) ||
                target < 1 ||
                target > total
              )
                return
              if (target !== page) onMove(target)
              setJumpOpen(false)
            }}
          >
            <label className="grid gap-1 text-sm">
              {t('react.jump-to-item', 'Jump to item')}
              <Input
                type="number"
                min={1}
                max={total}
                step={1}
                required
                value={jumpPage}
                onChange={(event) => setJumpPage(event.target.value)}
              />
            </label>
            <Button type="submit" size="sm">
              {t('react.go-to-item', 'Go')}
            </Button>
          </form>
        </PopoverContent>
      </Popover>
      {[
        {
          label: t('react.first-item', 'First item'),
          key: 'Shift+ArrowLeft',
          target: 1,
          icon: ChevronFirst,
        },
        {
          label: t('react.previous', 'Previous'),
          key: 'ArrowLeft',
          target: page - 1,
          icon: ChevronLeft,
        },
        {
          label: t('react.next', 'Next'),
          key: 'ArrowRight',
          target: page + 1,
          icon: ChevronRight,
        },
        {
          label: t('react.last-item', 'Last item'),
          key: 'Shift+ArrowRight',
          target: total ?? 0,
          icon: ChevronLast,
        },
      ].map(({ label, key, target, icon: Icon }) => (
        <Button
          key={key}
          type="button"
          size="icon-sm"
          variant="ghost"
          title={label}
          aria-label={label}
          aria-keyshortcuts={key}
          disabled={disabled || target < 1 || target > (total ?? 0) || target === page}
          onClick={() => onMove(target)}
        >
          <Icon aria-hidden="true" strokeWidth={2.5} />
        </Button>
      ))}
    </nav>
  )
}
