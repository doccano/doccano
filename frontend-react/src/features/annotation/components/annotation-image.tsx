import { useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { Example } from '@/features/dataset/types'
import { mediaSource } from '@/utils/media-source'
import type { Point, Size } from '../bounding-box-geometry'
import { useImageViewport, type ImageView } from '../hooks/use-image-viewport'
import type { ImageTone } from '../types'
import { imageToneFilter } from '../utils'
import { ImageZoomControls } from './image-zoom-controls'

export function AnnotationImage({
  example,
  tone,
  onSizeChange,
}: {
  example: Example
  tone: ImageTone
  onSizeChange: (size?: Size) => void
}) {
  const { t } = useTranslation()
  const source = mediaSource(example.filename)
  const viewport = useRef<HTMLDivElement>(null)
  const drag = useRef<{ pointer: number; point: Point; view: ImageView } | null>(null)
  const [screen, setScreen] = useState<Size>({ width: 0, height: 0 })
  const [image, setImage] = useState<Size>()
  const [failed, setFailed] = useState(false)
  const { ready, current, origin, pan, zoom } = useImageViewport(viewport, screen, image, () =>
    Boolean(drag.current),
  )

  useLayoutEffect(() => {
    const element = viewport.current
    if (!element) return
    const measure = () => setScreen({ width: element.clientWidth, height: element.clientHeight })
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  function updateImageSize(size?: Size) {
    setImage(size)
    setFailed(!size)
    onSizeChange(size)
  }

  function endDrag(pointer: number) {
    if (drag.current?.pointer === pointer) drag.current = null
  }

  return (
    <figure className="min-w-0 bg-muted">
      <div
        ref={viewport}
        role="group"
        aria-label={t('react.annotated-image', 'Image')}
        tabIndex={0}
        className={`relative h-[65vh] min-h-48 overflow-hidden focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring ${ready ? 'touch-none cursor-grab active:cursor-grabbing' : ''}`}
        onPointerDown={(event) => {
          if (!ready || drag.current || event.button !== 0) return
          drag.current = {
            pointer: event.pointerId,
            point: { x: event.clientX, y: event.clientY },
            view: current,
          }
          event.currentTarget.focus({ preventScroll: true })
          event.currentTarget.setPointerCapture(event.pointerId)
        }}
        onPointerMove={(event) => {
          const active = drag.current
          if (active?.pointer !== event.pointerId) return
          pan(active.view, { x: event.clientX - active.point.x, y: event.clientY - active.point.y })
        }}
        onPointerUp={(event) => endDrag(event.pointerId)}
        onPointerCancel={(event) => endDrag(event.pointerId)}
        onLostPointerCapture={(event) => endDrag(event.pointerId)}
        onKeyDown={(event) => {
          if (
            !ready ||
            event.defaultPrevented ||
            event.nativeEvent.isComposing ||
            event.ctrlKey ||
            event.metaKey ||
            event.altKey
          )
            return
          switch (event.key.toLowerCase()) {
            case '+':
              zoom.onIn()
              break
            case '-':
              zoom.onOut()
              break
            case 'f':
              zoom.onFit()
              break
            default:
              return
          }
          event.preventDefault()
        }}
      >
        {source && !failed ? (
          <img
            src={source}
            alt={example.upload_name || `Image #${example.id}`}
            draggable={false}
            className="pointer-events-none absolute max-w-none"
            style={{
              top: origin.y,
              left: origin.x,
              width: image && image.width * current.scale,
              height: image && image.height * current.scale,
              visibility: ready ? 'visible' : 'hidden',
              filter: imageToneFilter(tone),
            }}
            onLoad={(event) => {
              const { naturalWidth: width, naturalHeight: height } = event.currentTarget
              updateImageSize(width && height ? { width, height } : undefined)
            }}
            onError={() => updateImageSize()}
          />
        ) : (
          <p className="grid h-full place-items-center p-4 text-sm text-muted-foreground">
            {t('react.image-preview-unavailable', 'Image preview unavailable.')}
          </p>
        )}
      </div>
      <figcaption className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t bg-card px-3 py-1 text-card-foreground">
        {ready && (
          <p className="min-w-0 flex-[1_1_14rem] text-xs text-muted-foreground">
            {t('react.box-pan-help', 'Drag to pan. Scroll over the image to zoom.')}
          </p>
        )}
        <ImageZoomControls ready={ready} zoom={zoom} />
      </figcaption>
    </figure>
  )
}
