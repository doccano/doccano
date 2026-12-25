import { useEffect, useEffectEvent, useState, type RefObject } from 'react'
import { clamp, type Point, type Size } from '../bounding-box-geometry'

export type ImageView = { scale: number; offset: Point }

const centered = { x: 0, y: 0 }

export function useImageViewport(
  viewport: RefObject<HTMLDivElement | null>,
  screen: Size,
  image: Size | undefined,
  isZoomBlocked: () => boolean,
) {
  const [view, setView] = useState<ImageView>()
  const fit = image && Math.min(screen.width / image.width, screen.height / image.height)
  const current = view ?? { scale: fit || 1, offset: centered }
  const ready = Boolean(image && fit)
  const center = { x: screen.width / 2, y: screen.height / 2 }
  const origin = image
    ? {
        x: (screen.width - image.width * current.scale) / 2 + current.offset.x,
        y: (screen.height - image.height * current.scale) / 2 + current.offset.y,
      }
    : centered
  const minScale = Math.min(fit || 1, 0.1)
  const maxScale = Math.max(fit || 1, 16)

  function keepImageVisible(next: ImageView, size: Size): ImageView {
    const offsetLimit = (length: number, screenLength: number) =>
      (length + screenLength) / 2 - Math.min(40, length / 2, screenLength / 2)
    const x = offsetLimit(size.width * next.scale, screen.width)
    const y = offsetLimit(size.height * next.scale, screen.height)
    return { ...next, offset: { x: clamp(next.offset.x, -x, x), y: clamp(next.offset.y, -y, y) } }
  }

  function pan(start: ImageView, movement: Point) {
    if (!image || !ready) return
    const { scale, offset } = start
    setView(
      keepImageVisible(
        { scale, offset: { x: offset.x + movement.x, y: offset.y + movement.y } },
        image,
      ),
    )
  }

  function zoomBy(factor: number, anchor = center) {
    if (!image || !ready || isZoomBlocked()) return
    setView((previous) => {
      const { scale, offset } = previous ?? current
      const next = clamp(scale * factor, minScale, maxScale)
      const ratio = next / scale
      return keepImageVisible(
        {
          scale: next,
          offset: {
            x: offset.x * ratio + (center.x - anchor.x) * (ratio - 1),
            y: offset.y * ratio + (center.y - anchor.y) * (ratio - 1),
          },
        },
        image,
      )
    })
  }

  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (!ready || isZoomBlocked() || !event.deltaY) return
    event.preventDefault()
    const rect = viewport.current?.getBoundingClientRect()
    if (!rect) return
    const speed = event.deltaMode === 0 ? 0.002 : 0.05
    zoomBy(Math.exp(clamp(-event.deltaY * speed, -0.5, 0.5)), {
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    })
  })

  useEffect(() => {
    const element = viewport.current
    if (!element) return
    const handleWheel = (event: WheelEvent) => onWheel(event)
    element.addEventListener('wheel', handleWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleWheel)
  }, [viewport])

  return {
    ready,
    current,
    origin,
    pan,
    zoom: {
      scale: current.scale,
      minScale,
      maxScale,
      onIn: () => zoomBy(1.25),
      onOut: () => zoomBy(1 / 1.25),
      onFit: () => {
        if (ready && !isZoomBlocked()) setView(undefined)
      },
      onActualSize: () => setView({ scale: 1, offset: centered }),
    },
  }
}

export type ImageZoom = ReturnType<typeof useImageViewport>['zoom']
