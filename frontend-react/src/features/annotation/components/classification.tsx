import { Check, SquareChevronDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import type { ProjectLabel } from '@/features/labels/types'
import type { ProjectDetails } from '@/features/projects/types'
import { AnnotationWorkspace } from './annotation-workspace'
import { useAutoLabeling } from '../hooks/use-auto-labeling'
import { ResetAnnotationButton } from './reset-annotation-button'
import { useClassification } from '../hooks/use-classification'

import { matchesShortcut, shortcut } from '../utils'

export default function Classification({
  project,
  username,
}: {
  project: ProjectDetails
  username: string
}) {
  const { t } = useTranslation()
  const { workspace, labels, categories, mutation } = useClassification(project.id)
  const { example } = workspace
  const image = project.project_type === 'ImageClassification'
  const [selectLabels, setSelectLabels] = useState(false)
  const autoLabeling = useAutoLabeling(workspace, project.project_type, mutation.isPending)
  const busy = workspace.navigation.isPending || mutation.isPending || autoLabeling.busy
  const ready = Boolean(
    example && categories.data && labels.data && !categories.isError && !labels.isError && !busy,
  )
  const selectedIds = new Set(categories.data?.map(({ label }) => label))
  const single = project.single_class_classification

  function toggleLabel(label: ProjectLabel) {
    if (!ready || !example) return
    const categoryIds =
      categories.data?.filter((category) => category.label === label.id).map(({ id }) => id) ?? []
    mutation.mutate({
      exampleId: example.id,
      change: categoryIds.length
        ? { action: 'remove', categoryIds }
        : { action: 'add', label: label.id },
    })
  }

  useEffect(() => {
    if (!ready) return
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.repeat ||
        event.isComposing ||
        (event.target instanceof HTMLElement &&
          event.target.closest('input, textarea, select, button, [contenteditable]'))
      )
        return
      const label = labels.data?.find((item) => matchesShortcut(event, item))
      if (!label) return
      event.preventDefault()
      toggleLabel(label)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  return (
    <AnnotationWorkspace
      username={username}
      media={image ? 'image' : 'text'}
      guideline={project.guideline}
      workspace={workspace}
      autoLabeling={autoLabeling}
      busy={busy}
      error={mutation.error?.message}
      onNavigate={mutation.reset}
      onConfirm={() => {
        if (example) mutation.mutate({ exampleId: example.id, change: { action: 'confirm' } })
      }}
      actions={
        <>
          {!image && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              aria-pressed={selectLabels}
              title={t('react.label-select-mode', 'Label selection menu')}
              aria-label={t('react.label-select-mode', 'Label selection menu')}
              onClick={() => setSelectLabels((selected) => !selected)}
            >
              <SquareChevronDown aria-hidden="true" />
            </Button>
          )}
          <ResetAnnotationButton
            label={t('react.clear-labels', 'Clear labels')}
            disabled={!ready || !categories.data?.length}
            onConfirm={async () => {
              if (example)
                await mutation.mutateAsync({ exampleId: example.id, change: { action: 'clear' } })
            }}
          />
        </>
      }
      annotations={
        labels.isError || categories.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-labels', 'Could not load labels.')}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                void labels.refetch()
                void categories.refetch()
              }}
            >
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : labels.isPending || categories.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('react.loading-labels', 'Loading labels…')}
          </p>
        ) : labels.data?.length && selectLabels ? (
          <div className="grid max-w-lg gap-2">
            <select
              aria-label={t('labels.labels', 'Labels')}
              disabled={!ready}
              className="h-9 min-w-0 rounded-md border border-input bg-card px-2 text-sm"
              value={single ? String([...selectedIds][0] ?? '') : ''}
              onChange={(event) => {
                const id = event.target.value ? Number(event.target.value) : [...selectedIds][0]
                const label = labels.data.find((item) => item.id === id)
                if (label) toggleLabel(label)
              }}
            >
              <option value="">{t('react.select-annotation-label', 'Select a label')}</option>
              {labels.data
                .filter(({ id }) => single || !selectedIds.has(id))
                .map(({ id, text }) => (
                  <option key={id} value={id}>
                    {text}
                  </option>
                ))}
            </select>
            {!single && (
              <div className="flex flex-wrap gap-1">
                {labels.data
                  .filter(({ id }) => selectedIds.has(id))
                  .map((label) => (
                    <Button
                      key={label.id}
                      type="button"
                      size="xs"
                      variant="secondary"
                      disabled={!ready}
                      aria-label={t('react.remove-annotation-label', {
                        defaultValue: 'Remove label {label}',
                        label: label.text,
                      })}
                      onClick={() => toggleLabel(label)}
                    >
                      {label.text} <span aria-hidden="true">×</span>
                    </Button>
                  ))}
              </div>
            )}
          </div>
        ) : labels.data?.length ? (
          <div
            role="group"
            aria-label={
              project.single_class_classification
                ? t('react.labels-single-selection', 'Labels (single selection)')
                : t('labels.labels', 'Labels')
            }
            className="flex flex-wrap gap-1"
          >
            {labels.data.map((label) => {
              const selected = selectedIds.has(label.id)
              const keys = shortcut(label)
              return (
                <Button
                  key={label.id}
                  type="button"
                  size="sm"
                  variant={selected ? 'secondary' : 'ghost'}
                  className="h-auto min-h-8 max-w-full whitespace-normal aria-pressed:inset-ring-1 aria-pressed:inset-ring-primary"
                  disabled={!ready}
                  aria-pressed={selected}
                  onClick={() => toggleLabel(label)}
                >
                  <span
                    aria-hidden="true"
                    className="size-2 shrink-0 rounded-full bg-primary"
                    style={{ backgroundColor: label.background_color }}
                  />
                  <span className="wrap-anywhere">{label.text}</span>
                  {keys && <kbd className="rounded border px-1 text-xs">{keys}</kbd>}
                  <Check
                    aria-hidden="true"
                    strokeWidth={2.5}
                    className={selected ? 'size-4 text-primary' : 'invisible size-4'}
                  />
                </Button>
              )
            })}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            {t(
              'react.no-category-labels-are-defined-for-this-project',
              'No category labels are defined for this project.',
            )}
          </p>
        )
      }
    />
  )
}
