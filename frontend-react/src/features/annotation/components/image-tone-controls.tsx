import { useTranslation } from 'react-i18next'
import type { ImageTone } from '../types'

export function ImageToneControls({
  tone,
  onChange,
}: {
  tone: ImageTone
  onChange: (tone: ImageTone) => void
}) {
  const { t } = useTranslation()
  return (
    <>
      <ImageDisplaySlider
        label={t('react.box-brightness', 'Brightness')}
        min={25}
        max={250}
        unit="%"
        value={tone.brightness}
        onChange={(brightness) => onChange({ ...tone, brightness })}
      />
      <ImageDisplaySlider
        label={t('react.box-contrast', 'Contrast')}
        min={25}
        max={250}
        unit="%"
        value={tone.contrast}
        onChange={(contrast) => onChange({ ...tone, contrast })}
      />
    </>
  )
}

export function ImageDisplaySlider({
  label,
  min,
  max,
  unit,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  unit: string
  value: number
  onChange: (value: number) => void
}) {
  return (
    <label className="grid gap-1">
      <span className="flex justify-between gap-2">
        {label}{' '}
        <span className="tabular-nums text-muted-foreground" aria-hidden="true">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        className="w-full"
        min={min}
        max={max}
        value={value}
        aria-valuetext={`${value}${unit}`}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  )
}
