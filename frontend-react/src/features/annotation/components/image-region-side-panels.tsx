import { Eye, EyeOff } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { ProjectLabel } from '@/features/labels/types'
import type { Size } from '../bounding-box-geometry'
import type { RegionAppearance } from '../types'
import { shortcut } from '../utils'
import { ImageDisplaySlider, ImageToneControls } from './image-tone-controls'

type DisclosureProps = {
  open: boolean
  onToggle: (open: boolean) => void
}

export function ImageRegionDisplayPanel({
  open,
  onToggle,
  appearance,
  onAppearanceChange,
}: DisclosureProps & {
  appearance: RegionAppearance
  onAppearanceChange: (appearance: RegionAppearance) => void
}) {
  const { t } = useTranslation()
  return (
    <details
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
      className="min-w-0"
    >
      <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
        {t('react.box-view-settings', 'Display settings')}
      </summary>
      <div className="grid gap-3 px-3 pb-3 text-sm">
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={appearance.names}
            onChange={(event) => onAppearanceChange({ ...appearance, names: event.target.checked })}
          />
          {t('react.box-show-names', 'Show label names')}
        </label>
        <ImageToneControls
          tone={{ brightness: appearance.brightness, contrast: appearance.contrast }}
          onChange={(tone) => onAppearanceChange({ ...appearance, ...tone })}
        />
        {(
          [
            ['opacity', t('react.box-fill-opacity', 'Fill opacity'), 0, 100, '%'],
            ['stroke', t('react.box-stroke-width', 'Stroke width'), 1, 8, ' px'],
          ] as const
        ).map(([field, text, min, max, unit]) => (
          <ImageDisplaySlider
            key={field}
            label={text}
            min={min}
            max={max}
            unit={unit}
            value={appearance[field]}
            onChange={(value) => onAppearanceChange({ ...appearance, [field]: value })}
          />
        ))}
      </div>
    </details>
  )
}

export function ImageRegionLabelsPanel({
  open,
  onToggle,
  labels,
  label,
  counts,
  hiddenLabels,
  labelStyle,
  busy,
  onLabelSelect,
  onLabelVisibilityToggle,
}: DisclosureProps & {
  labels: ProjectLabel[]
  label?: number
  counts: Map<number, number>
  hiddenLabels: Set<number>
  labelStyle: (id: number) => { color: string }
  busy: boolean
  onLabelSelect: (id: number) => void
  onLabelVisibilityToggle: (id: number) => void
}) {
  const { t } = useTranslation()
  return (
    <details
      open={open}
      onToggle={(event) => onToggle(event.currentTarget.open)}
      className="min-w-0"
    >
      <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
        {t('labels.labels', 'Labels')}
      </summary>
      <ul className="mx-3 mb-3 grid max-h-52 gap-1 overflow-auto">
        {labels.map((item) => {
          const keys = shortcut(item)
          return (
            <li key={item.id} className="flex min-w-0 items-center gap-1">
              <Button
                type="button"
                size="sm"
                variant={label === item.id ? 'secondary' : 'ghost'}
                className="min-w-0 flex-1 justify-start px-2"
                disabled={busy}
                aria-pressed={label === item.id}
                aria-keyshortcuts={
                  keys.replace('ctrl', 'Control').replace('shift', 'Shift') || undefined
                }
                title={item.text}
                onClick={() => onLabelSelect(item.id)}
              >
                <span
                  className="size-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: labelStyle(item.id).color }}
                />
                <span className="min-w-0 flex-1 truncate text-left">{item.text}</span>
                {keys && (
                  <kbd className="rounded border px-1 font-mono text-xs text-muted-foreground">
                    {keys}
                  </kbd>
                )}
                <span className="min-w-4 text-right text-xs tabular-nums text-muted-foreground">
                  {counts.get(item.id) ?? 0}
                </span>
              </Button>
              <RegionVisibilityButton
                name={item.text}
                shown={!hiddenLabels.has(item.id)}
                onClick={() => onLabelVisibilityToggle(item.id)}
              />
            </li>
          )
        })}
      </ul>
    </details>
  )
}

export function ImageRegionDetailsPanel({
  open,
  onToggle,
  filename,
  imageSize,
}: {
  open: boolean
  onToggle?: DisclosureProps['onToggle']
  filename?: string | null
  imageSize?: Size
}) {
  const { t } = useTranslation()
  return (
    <details
      open={open}
      onToggle={onToggle && ((event) => onToggle(event.currentTarget.open))}
      className="min-w-0"
    >
      <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold">
        {t('react.box-image-details', 'Image details')}
      </summary>
      <dl className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 px-3 pb-3 text-sm">
        <dt className="col-span-2 text-muted-foreground">{t('react.filename', 'File name')}</dt>
        <dd className="col-span-2 wrap-anywhere">{filename || '—'}</dd>
        <dt className="text-muted-foreground">{t('react.box-image-width', 'Width (px)')}</dt>
        <dd className="text-right tabular-nums">{imageSize?.width ?? '—'}</dd>
        <dt className="text-muted-foreground">{t('react.box-image-height', 'Height (px)')}</dt>
        <dd className="text-right tabular-nums">{imageSize?.height ?? '—'}</dd>
      </dl>
    </details>
  )
}

export function RegionVisibilityButton(
  props: { shown: boolean; onClick: () => void } & ({ name: string } | { label: string }),
) {
  const { t } = useTranslation()
  const { shown, onClick } = props
  const label =
    'label' in props
      ? props.label
      : shown
        ? t('react.box-hide-item', { defaultValue: 'Hide {name}', name: props.name })
        : t('react.box-show-item', { defaultValue: 'Show {name}', name: props.name })
  return (
    <Button
      type="button"
      size="icon-sm"
      variant="ghost"
      className={shown ? undefined : 'text-muted-foreground'}
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      {shown ? <Eye aria-hidden="true" /> : <EyeOff aria-hidden="true" />}
    </Button>
  )
}
