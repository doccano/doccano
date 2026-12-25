import type { Ref } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { isValidPolygon } from '../segmentation-geometry'
import type { RegionTool } from '../types'
import type { ImageZoom } from '../hooks/use-image-viewport'
import { ImageZoomControls } from './image-zoom-controls'

export function ImageRegionCanvasStatus({
  ref,
  tool,
  segmentation,
  hasLabel,
  disabled,
  ready,
  polygon,
  zoom,
}: {
  ref: Ref<HTMLElement>
  tool: RegionTool
  segmentation: boolean
  hasLabel: boolean
  disabled: boolean
  ready: boolean
  polygon?: {
    points: number[]
    onFinish: () => void
    onUndoPoint: () => void
    onCancel: () => void
  }
  zoom: ImageZoom
}) {
  const { t } = useTranslation()
  const drawingPolygon = Boolean(polygon?.points.length)

  return (
    <figcaption
      ref={ref}
      className="relative flex flex-wrap items-center gap-x-3 gap-y-1 border-t bg-card px-3 py-1 text-card-foreground after:pointer-events-none after:absolute after:inset-x-0 after:top-full after:h-px after:bg-border"
    >
      <div className="grid min-w-0 flex-[1_1_14rem] text-xs text-muted-foreground">
        <p
          className={`col-start-1 row-start-1 self-center ${disabled || drawingPolygon ? 'invisible' : ''}`}
        >
          {tool === 'pan'
            ? t('react.box-pan-help', 'Drag to pan. Scroll over the image to zoom.')
            : tool === 'edit'
              ? segmentation
                ? t(
                    'react.polygon-edit-help',
                    'Shift-click to select several polygons. Drag to move, click an edge to add a vertex, or double-click a vertex to remove it.',
                  )
                : t(
                    'react.box-select-help',
                    'Shift-click to add to the selection. Click again to cycle through overlapping boxes.',
                  )
              : !hasLabel
                ? segmentation
                  ? t('react.polygon-no-labels', 'Create a label before drawing polygons.')
                  : t('react.box-no-labels', 'Create a label before drawing boxes.')
                : segmentation
                  ? t(
                      'react.polygon-draw-help',
                      'Click to place vertices. Click the first vertex or press Enter to finish.',
                    )
                  : t('react.drag-on-the-image-to-draw-a-box', 'Drag on the image to draw a box.')}
        </p>
        {polygon && (
          <div
            className={`col-start-1 row-start-1 flex flex-wrap items-center gap-1 ${disabled || !drawingPolygon ? 'invisible' : ''}`}
          >
            <Button
              type="button"
              size="sm"
              variant="secondary"
              aria-keyshortcuts="Enter"
              disabled={disabled || !isValidPolygon(polygon.points)}
              onClick={polygon.onFinish}
            >
              {t('react.finish-polygon', 'Finish polygon')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-keyshortcuts="Backspace"
              disabled={disabled || !drawingPolygon}
              onClick={polygon.onUndoPoint}
            >
              {t('react.undo-point', 'Undo point')}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              aria-keyshortcuts="Escape"
              disabled={disabled || !drawingPolygon}
              onClick={polygon.onCancel}
            >
              {t('react.cancel-polygon', 'Cancel polygon')}
            </Button>
          </div>
        )}
        <p role="status" className="col-start-1 row-start-1">
          <span className={disabled ? undefined : 'invisible'}>
            {t('react.box-saving', 'Saving…')}
          </span>
        </p>
      </div>
      <ImageZoomControls ready={ready} zoom={zoom} />
    </figcaption>
  )
}
