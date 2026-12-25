import { Fullscreen, Scaling } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { ImageZoom } from '../hooks/use-image-viewport'

export function ImageZoomControls({ ready, zoom }: { ready: boolean; zoom: ImageZoom }) {
  const { t } = useTranslation()
  const zoomIn = t('react.canvas-zoom-in', 'Zoom in')
  const zoomOut = t('react.canvas-zoom-out', 'Zoom out')
  const fitImage = t('react.box-fit-image', 'Fit to screen')
  const actualSize = t('react.box-actual-size', 'Actual size (100%)')

  return (
    <div className="ml-auto flex shrink-0 items-center gap-0.5">
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={zoomOut}
        title={zoomOut}
        disabled={!ready || zoom.scale <= zoom.minScale}
        onClick={zoom.onOut}
      >
        <span aria-hidden="true">−</span>
      </Button>
      <output className="min-w-12 text-center text-sm tabular-nums">
        {ready ? `${Math.round(zoom.scale * 100)}%` : '—'}
      </output>
      <Button
        type="button"
        size="icon-sm"
        variant="ghost"
        aria-label={zoomIn}
        title={zoomIn}
        disabled={!ready || zoom.scale >= zoom.maxScale}
        onClick={zoom.onIn}
      >
        <span aria-hidden="true">+</span>
      </Button>
      <div className="ml-1 flex gap-0.5 border-l pl-1">
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={fitImage}
          title={fitImage}
          aria-keyshortcuts="F"
          disabled={!ready}
          onClick={zoom.onFit}
        >
          <Fullscreen aria-hidden="true" strokeWidth={1.5} className="size-5" />
        </Button>
        <Button
          type="button"
          size="icon-sm"
          variant="ghost"
          aria-label={actualSize}
          title={actualSize}
          disabled={!ready}
          onClick={zoom.onActualSize}
        >
          <Scaling aria-hidden="true" strokeWidth={1.5} className="size-5" />
        </Button>
      </div>
    </div>
  )
}
