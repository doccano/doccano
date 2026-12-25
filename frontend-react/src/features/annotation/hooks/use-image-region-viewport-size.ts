import { useLayoutEffect, useState, type RefObject } from 'react'
import type { Size } from '../bounding-box-geometry'

export function useImageRegionViewportSize(
  viewport: RefObject<HTMLDivElement | null>,
  statusBar: RefObject<HTMLElement | null>,
) {
  const [verticalInset, setVerticalInset] = useState(0)
  const [screen, setScreen] = useState<Size>({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const element = viewport.current
    const caption = statusBar.current
    if (!element || !caption) return
    const main = element.closest('main')
    const card = element.closest('[data-slot="card"]')
    const measure = () => {
      const { clientWidth: width, clientHeight: height } = element
      const top = element.getBoundingClientRect().top + window.scrollY
      const bottomPadding = main ? Number.parseFloat(getComputedStyle(main).paddingBottom) : 0
      const bottomBorder = card ? Number.parseFloat(getComputedStyle(card).borderBottomWidth) : 0
      setVerticalInset(top + caption.getBoundingClientRect().height + bottomPadding + bottomBorder)
      setScreen((previous) =>
        previous.width === width && previous.height === height ? previous : { width, height },
      )
    }
    measure()
    const observer = new ResizeObserver(measure)
    for (const target of [
      element,
      caption,
      main,
      main?.previousElementSibling,
      card?.firstElementChild,
    ]) {
      if (target) observer.observe(target)
    }
    window.addEventListener('resize', measure)
    return () => {
      observer.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [viewport, statusBar])

  return { verticalInset, screen }
}
