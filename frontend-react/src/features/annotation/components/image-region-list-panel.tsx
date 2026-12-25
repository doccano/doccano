import { CopyPlus, Lock, LockOpen, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { ProjectLabel } from '@/features/labels/types'
import type { ImageRegion } from '../types'
import { RegionVisibilityButton } from './image-region-side-panels'

export function ImageRegionListPanel({
  open,
  onToggle,
  boxes,
  segmentation,
  labels,
  labelStyle,
  selected,
  selectedLabel,
  locked,
  editableCount,
  canDuplicate,
  hidden,
  showBoxes,
  busy,
  onSelectAll,
  onClearSelection,
  onRelabel,
  onToggleLocks,
  onDuplicate,
  onRemove,
  onPick,
  onRegionVisibilityToggle,
  onToggleRegions,
}: {
  open: boolean
  onToggle: (open: boolean) => void
  boxes: ImageRegion[]
  segmentation: boolean
  labels: ProjectLabel[]
  labelStyle: (id: number) => { name: string; color: string }
  selected: Set<string>
  selectedLabel?: number
  locked: Set<string>
  editableCount: number
  canDuplicate: boolean
  hidden: Set<string>
  showBoxes: boolean
  busy: boolean
  onSelectAll: () => void
  onClearSelection: () => void
  onRelabel: (label: number) => void
  onToggleLocks: () => void
  onDuplicate: () => void
  onRemove: () => void
  onPick: (uuid: string, additive: boolean) => void
  onRegionVisibilityToggle: (uuid: string) => void
  onToggleRegions: () => void
}) {
  const { t } = useTranslation()
  const allSelected = boxes.length > 0 && selected.size === boxes.length
  const allLocked = selected.size > 0 && editableCount === 0
  const lockLabel = allLocked ? t('react.box-unlock', 'Unlock') : t('react.box-lock', 'Lock')
  const lockedLabel = t('react.box-locked', 'Locked')
  const duplicateLabel = t('react.box-duplicate', 'Duplicate')
  const deleteLabel = t('generic.delete', 'Delete')
  const title = segmentation ? t('react.polygons', 'Polygons') : t('react.boxes', 'Boxes')
  const unknown = t('react.unknown-label', 'Unknown label')

  const labelSelect = (
    <select
      className="h-8 min-w-0 flex-1 rounded-md border bg-card px-2 text-sm"
      aria-label={t('react.box-change-label', 'Change label')}
      value={selectedLabel ?? ''}
      disabled={busy || !editableCount || !labels.length}
      onChange={(event) => onRelabel(Number(event.target.value))}
    >
      <option value="" disabled>
        {selected.size === 1 ? unknown : t('react.box-change-label', 'Change label')}
      </option>
      {labels.map(({ id, text }) => (
        <option key={id} value={id}>
          {text}
        </option>
      ))}
    </select>
  )
  const lockButton = (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      aria-label={lockLabel}
      title={lockLabel}
      aria-keyshortcuts="L"
      disabled={busy}
      onClick={onToggleLocks}
    >
      {allLocked ? <Lock aria-hidden="true" /> : <LockOpen aria-hidden="true" />}
    </Button>
  )
  const selectionActions = (
    <>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={duplicateLabel}
        title={duplicateLabel}
        aria-keyshortcuts="Control+D Meta+D"
        disabled={busy || !canDuplicate}
        onClick={onDuplicate}
      >
        <CopyPlus aria-hidden="true" />
      </Button>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        className="text-destructive"
        aria-label={deleteLabel}
        title={deleteLabel}
        aria-keyshortcuts="Delete Backspace"
        disabled={busy || !editableCount}
        onClick={onRemove}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </>
  )

  return (
    <div className="relative min-w-0">
      <details
        open={open}
        onToggle={(event) => onToggle(event.currentTarget.open)}
        className="min-w-0"
      >
        <summary className="cursor-pointer py-2.5 ps-3 pe-12 text-sm font-semibold">
          {title} <span className="tabular-nums text-muted-foreground">{boxes.length}</span>
        </summary>
        <div className="grid gap-2 px-3 pb-3">
          <div className="flex justify-end">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-auto px-2 py-1 text-xs"
              disabled={busy || !boxes.length}
              onClick={allSelected ? onClearSelection : onSelectAll}
            >
              {allSelected
                ? t('react.box-clear-selection', 'Clear selection')
                : t('react.box-select-all', 'Select all')}
            </Button>
          </div>
          {selected.size > 1 && (
            <div className="grid gap-2 rounded-md border bg-muted/40 p-2">
              <p role="status" className="text-xs text-muted-foreground">
                {t('react.box-selection-count', {
                  defaultValue: '{selected} selected',
                  selected: selected.size,
                })}
                {editableCount !== selected.size &&
                  ` · ${t('react.box-locked-count', { defaultValue: '{locked} locked', locked: selected.size - editableCount })}`}
              </p>
              {labelSelect}
              <div className="flex flex-wrap gap-1">
                {selectionActions}
                {lockButton}
              </div>
            </div>
          )}
          <ul className="grid max-h-64 gap-1 overflow-auto">
            {boxes.map((box, index) => {
              const { name, color } = labelStyle(box.label)
              const annotation = `${index + 1}. ${name}`
              const isLocked = locked.has(box.uuid)
              const editing = selected.size === 1 && selected.has(box.uuid)
              const visibility = (
                <RegionVisibilityButton
                  name={annotation}
                  shown={!hidden.has(box.uuid)}
                  onClick={() => onRegionVisibilityToggle(box.uuid)}
                />
              )
              return (
                <li
                  key={box.uuid}
                  className={`flex min-w-0 flex-wrap items-center gap-1 rounded-md ${selected.has(box.uuid) ? 'bg-secondary' : ''}`}
                >
                  <input
                    type="checkbox"
                    className="ml-1.5 shrink-0"
                    aria-label={t('react.box-select-item', {
                      defaultValue: 'Select {name}',
                      name: annotation,
                    })}
                    checked={selected.has(box.uuid)}
                    disabled={busy}
                    onChange={() => onPick(box.uuid, true)}
                  />
                  {editing ? (
                    <>
                      <div className="flex min-w-0 flex-[1_1_7rem] items-center gap-1.5">
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        {labelSelect}
                      </div>
                      <div className="ml-auto flex items-center">
                        {selectionActions}
                        {lockButton}
                        {visibility}
                      </div>
                    </>
                  ) : (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="min-w-0 flex-1 justify-start px-1.5"
                        aria-pressed={selected.has(box.uuid)}
                        disabled={busy}
                        title={isLocked ? `${annotation} · ${lockedLabel}` : annotation}
                        onClick={(event) =>
                          onPick(box.uuid, event.shiftKey || event.ctrlKey || event.metaKey)
                        }
                      >
                        <span
                          className="size-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: color }}
                        />
                        <span className="truncate">{annotation}</span>
                        {isLocked && <span className="sr-only">{lockedLabel}</span>}
                      </Button>
                      <div className="flex shrink-0 items-center">
                        <span
                          className="grid size-8 place-items-center text-muted-foreground [&>svg]:size-4"
                          title={isLocked ? lockedLabel : undefined}
                        >
                          {isLocked && <Lock aria-hidden="true" />}
                        </span>
                        {visibility}
                      </div>
                    </>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </details>
      <div className="absolute end-2 top-1">
        <RegionVisibilityButton
          label={
            showBoxes
              ? segmentation
                ? t('react.polygon-hide-all', 'Hide all polygons')
                : t('react.box-hide-all', 'Hide all boxes')
              : segmentation
                ? t('react.polygon-show-all', 'Show all polygons')
                : t('react.box-show-boxes', 'Show all boxes')
          }
          shown={showBoxes}
          onClick={() => onToggleRegions()}
        />
      </div>
    </div>
  )
}
