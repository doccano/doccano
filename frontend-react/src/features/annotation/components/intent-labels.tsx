import { useTranslation } from 'react-i18next'
import { useEffect } from 'react'
import { Button } from '@/components/ui/button'
import type { AnnotationChange, Category } from '../types'
import { matchesShortcut, shortcut } from '../utils'
import type { ProjectLabel } from '@/features/labels/types'

export function IntentLabels({
  labels,
  categories,
  busy,
  change,
}: {
  labels: ProjectLabel[]
  categories: Category[]
  busy: boolean
  change: (change: AnnotationChange) => void
}) {
  const { t } = useTranslation()
  function toggle(label: ProjectLabel) {
    if (busy) return
    const categoryIds = categories
      .filter((category) => category.label === label.id)
      .map(({ id }) => id)
    change(
      categoryIds.length ? { action: 'remove', categoryIds } : { action: 'add', label: label.id },
    )
  }

  useEffect(() => {
    if (busy) return
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        (event.target instanceof HTMLElement &&
          event.target.closest(
            'input, textarea, select, button, [contenteditable], [role="dialog"]',
          ))
      )
        return
      const label = labels.find((label) => matchesShortcut(event, label))
      if (!label) return
      event.preventDefault()
      toggle(label)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <section aria-label={t('react.intents', 'Intents')} className="grid gap-2">
      <h2 className="text-sm font-semibold">{t('react.intents', 'Intents')}</h2>
      {labels.length ? (
        <div className="flex flex-wrap gap-2">
          {labels.map((label) => {
            const selected = categories.some((category) => category.label === label.id)
            const keys = shortcut(label)
            return (
              <Button
                key={label.id}
                type="button"
                size="sm"
                variant={selected ? 'secondary' : 'outline'}
                disabled={busy}
                aria-pressed={selected}
                onClick={() => toggle(label)}
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: label.background_color }}
                />
                {label.text}
                {keys && <kbd className="rounded border px-1 text-xs">{keys}</kbd>}
              </Button>
            )
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          {t(
            'react.no-intent-labels-are-defined-for-this-project',
            'No intent labels are defined for this project.',
          )}
        </p>
      )}
    </section>
  )
}
