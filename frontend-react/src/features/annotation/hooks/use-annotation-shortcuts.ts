import { useEffect } from 'react'

export function useAnnotationShortcuts({
  page,
  total,
  onMove,
  onConfirm,
}: {
  page: number
  total: number | undefined
  onMove?: (page: number) => void
  onConfirm?: () => void
}) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.isComposing ||
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        (event.target instanceof Element &&
          event.target.closest(
            'input, textarea, select, button, summary, a[href], [contenteditable], [role="button"], audio, video',
          )) ||
        document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]') ||
        window.getSelection()?.isCollapsed === false
      )
        return

      if (event.key === 'Enter' && !event.shiftKey && onConfirm) {
        event.preventDefault()
        onConfirm()
      } else if (
        onMove &&
        total !== undefined &&
        (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
      ) {
        const previous = event.key === 'ArrowLeft'
        const next = event.shiftKey ? (previous ? 1 : total) : page + (previous ? -1 : 1)
        if (next < 1 || next > total || next === page) return
        event.preventDefault()
        onMove(next)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })
}
