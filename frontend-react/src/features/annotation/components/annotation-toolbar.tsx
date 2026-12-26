import { Check, MoveHorizontal, Search, WandSparkles, X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import type { useAnnotationDocuments } from '../hooks/use-annotation-documents'
import type { useAutoLabeling } from '../hooks/use-auto-labeling'

type AnnotationFilters = Pick<
  ReturnType<typeof useAnnotationDocuments>['location'],
  'search' | 'status' | 'ordering'
>

export function AnnotationToolbar({
  filters,
  showSearch,
  busy,
  onFilterChange,
  confirmation,
  actions,
  afterConfirmation,
  autoLabeling,
  wideScreen,
  onToggleWideScreen,
  panelButtons,
  navigation,
}: {
  filters: AnnotationFilters
  showSearch: boolean
  busy: boolean
  onFilterChange: (filters: Partial<AnnotationFilters>) => void
  confirmation: { checked: boolean | undefined; disabled: boolean; onToggle: () => void }
  actions?: ReactNode
  afterConfirmation?: ReactNode
  autoLabeling?: ReturnType<typeof useAutoLabeling>
  wideScreen: boolean
  onToggleWideScreen: () => void
  panelButtons: ReactNode
  navigation: ReactNode
}) {
  const { t } = useTranslation()
  const { search, status, ordering } = filters
  const wideScreenLabel = t('react.wide-screen-mode', 'Widescreen mode')
  const confirmationLabel = t('react.toggle-confirmation', 'Confirm or undo confirmation')
  const autoLabelingTitle = t('react.auto-labeling', 'Auto Labeling')
  const autoLabelingTip =
    autoLabeling &&
    (autoLabeling.enabled
      ? t('react.disable-auto-labeling', 'Disable auto labeling')
      : autoLabeling.checking
        ? t('generic.loading', 'Loading…')
        : autoLabeling.checkFailed
          ? t('react.auto-labeling-status-error', 'Could not check auto labeling settings.')
          : autoLabeling.configured
            ? t('react.enable-auto-labeling', 'Enable auto labeling for unconfirmed items')
            : t(
                'react.auto-labeling-not-configured',
                'Auto labeling is not configured for this project.',
              ))

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b p-4">
        <form
          key={search}
          role={showSearch ? 'search' : undefined}
          className="flex min-w-0 flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (busy || !showSearch) return
            const value = String(new FormData(event.currentTarget).get('search') ?? '').trim()
            onFilterChange({ search: value })
          }}
        >
          {showSearch && (
            <div className="relative w-48 max-w-full">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute inset-s-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                name="search"
                type="search"
                aria-label={t('generic.search', 'Search')}
                aria-keyshortcuts="Enter"
                enterKeyHint="search"
                placeholder={`${t('generic.search', 'Search')}…`}
                defaultValue={search}
                className="ps-9"
                disabled={busy}
              />
            </div>
          )}
          <select
            aria-label={t('react.confirmation-status', 'Confirmation status')}
            value={status}
            disabled={busy}
            className="h-8 rounded-md border bg-card px-2 text-sm"
            onChange={(event) => onFilterChange({ status: event.target.value })}
          >
            <option value="">{t('react.all-statuses', 'All statuses')}</option>
            <option value="false">{t('react.unconfirmed', 'Unconfirmed')}</option>
            <option value="true">{t('react.confirmed', 'Confirmed')}</option>
          </select>
          <select
            aria-label={t('react.annotation-order', 'Annotation order')}
            value={ordering}
            className="h-8 rounded-md border bg-card px-2 text-sm"
            disabled={busy}
            onChange={(event) => onFilterChange({ ordering: event.target.value })}
          >
            <option value="">{t('react.default-order', 'Default order')}</option>
            <option value="score">{t('react.lowest-score-first', 'Lowest score first')}</option>
            <option value="-score">{t('react.highest-score-first', 'Highest score first')}</option>
            {ordering && ordering !== 'score' && ordering !== '-score' && (
              <option value={ordering}>{t('react.dataset-order', 'Dataset order')}</option>
            )}
          </select>
        </form>
        <fieldset
          className="flex min-w-0 flex-wrap items-center gap-2"
          disabled={confirmation.disabled}
        >
          {actions}
          <Button
            type="button"
            variant={confirmation.checked ? 'secondary' : 'ghost'}
            size="icon-sm"
            disabled={confirmation.disabled}
            title={
              confirmation.checked === undefined
                ? confirmationLabel
                : confirmation.checked
                  ? t('annotation.checkedTooltip', 'Confirmed')
                  : t('annotation.notCheckedTooltip', 'Unconfirmed')
            }
            aria-label={confirmationLabel}
            aria-keyshortcuts="Enter"
            aria-pressed={confirmation.checked}
            onClick={confirmation.onToggle}
          >
            {confirmation.checked === false ? (
              <X aria-hidden="true" />
            ) : (
              <Check aria-hidden="true" />
            )}
          </Button>
          {afterConfirmation}
        </fieldset>
        <div className="flex flex-wrap items-center gap-2">
          {autoLabeling?.supported && (
            <span className="inline-flex" title={autoLabelingTip}>
              <Button
                type="button"
                size="icon-sm"
                variant={autoLabeling.enabled ? 'secondary' : 'ghost'}
                aria-label={autoLabelingTitle}
                aria-pressed={autoLabeling.enabled}
                disabled={!autoLabeling.enabled && (busy || !autoLabeling.configured)}
                onClick={autoLabeling.toggle}
              >
                <WandSparkles aria-hidden="true" strokeWidth={1.75} />
              </Button>
            </span>
          )}
          {panelButtons}
          <Button
            type="button"
            size="icon-sm"
            variant={wideScreen ? 'secondary' : 'ghost'}
            title={wideScreenLabel}
            aria-label={wideScreenLabel}
            aria-pressed={wideScreen}
            onClick={onToggleWideScreen}
          >
            <MoveHorizontal aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </div>
        {navigation}
      </div>
      {autoLabeling?.busy && (
        <p role="status" className="border-b px-4 py-2 text-sm text-muted-foreground">
          {t('react.auto-labeling-running', 'Applying auto labeling…')}
        </p>
      )}
      {autoLabeling?.error && (
        <p role="alert" className="border-b px-4 py-2 text-sm text-destructive">
          {t('react.auto-labeling-stopped', 'Auto labeling stopped.')} {autoLabeling.error.message}
        </p>
      )}
    </>
  )
}
