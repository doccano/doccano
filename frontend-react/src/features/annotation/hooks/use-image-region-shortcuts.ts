import { useEffect, useEffectEvent, useState, type RefObject } from 'react'
import type { ProjectLabel } from '@/features/labels/types'
import type { RegionTool } from '../types'
import { matchesShortcut } from '../utils'

type ViewControls = {
  fitToScreen: () => void
  zoomIn: () => void
  zoomOut: () => void
}

export function useImageRegionShortcuts({
  editor,
  canvas,
  busy,
  canPan,
  canDraw,
  labels,
  onLabelSelect,
  onChangeTool,
  onHistory,
  onToggleNames,
  onToggleRegions,
  onSelectAll,
  onDuplicate,
  onToggleLocks,
  onRemove,
  onClearSelection,
}: {
  editor: RefObject<HTMLDivElement | null>
  canvas: RefObject<ViewControls | null>
  busy: boolean
  canPan: boolean
  canDraw: boolean
  labels: ProjectLabel[]
  onLabelSelect: (id: number) => void
  onChangeTool: (tool: RegionTool) => void
  onHistory: (type: 'undo' | 'redo') => void
  onToggleNames: () => void
  onToggleRegions: () => void
  onSelectAll?: () => void
  onDuplicate?: () => void
  onToggleLocks?: () => void
  onRemove?: () => void
  onClearSelection?: () => void
}) {
  const [temporaryPan, setTemporaryPan] = useState(false)

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (
      busy ||
      event.defaultPrevented ||
      event.isComposing ||
      (event.target instanceof Element &&
        event.target.closest(
          'input:not([type="checkbox"]), textarea, select, [contenteditable], a[href]',
        )) ||
      document.querySelector('[role="dialog"], [role="alertdialog"], [role="menu"]') ||
      window.getSelection()?.isCollapsed === false
    )
      return

    const key = event.key.toLowerCase()
    const command = event.ctrlKey || event.metaKey
    const inEditor = event.target instanceof Node && editor.current?.contains(event.target)

    if (key === ' ' && !command && !event.altKey && !event.shiftKey && canPan) {
      // Space still activates focused buttons and disclosure controls.
      if (
        event.target instanceof Element &&
        event.target.closest('button, summary, input, [role="button"]')
      )
        return
      event.preventDefault()
      setTemporaryPan(true)
      return
    }
    if (event.repeat) return

    const match = labels.find((item) => matchesShortcut(event, item))
    if (match) {
      event.preventDefault()
      onLabelSelect(match.id)
      return
    }

    if (event.altKey) return
    if (command) {
      if (key === 'z' || key === 'y') {
        event.preventDefault()
        onHistory(event.shiftKey || key === 'y' ? 'redo' : 'undo')
      } else if (!event.shiftKey && key === 'a' && inEditor && onSelectAll) {
        event.preventDefault()
        onSelectAll()
      } else if (!event.shiftKey && key === 'd' && onDuplicate) {
        event.preventDefault()
        onDuplicate()
      }
      return
    }

    if (event.shiftKey && key !== '+') return
    switch (key) {
      case 'v':
        onChangeTool('edit')
        break
      case 'r':
        if (!canDraw) return
        onChangeTool('draw')
        break
      case 'f':
        canvas.current?.fitToScreen()
        break
      case '+':
        canvas.current?.zoomIn()
        break
      case '-':
        canvas.current?.zoomOut()
        break
      case 't':
        onToggleNames()
        break
      case 'h':
        onToggleRegions()
        break
      case 'l':
        if (!onToggleLocks) return
        onToggleLocks()
        break
      case 'delete':
      case 'backspace':
        if (!onRemove) return
        onRemove()
        break
      case 'escape':
        if (!inEditor || !onClearSelection) return
        onClearSelection()
        break
      default:
        return
    }
    event.preventDefault()
  })

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => onShortcut(event)
    const releasePan = () => setTemporaryPan(false)
    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.key === ' ' || event.code === 'Space') releasePan()
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('blur', releasePan)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('blur', releasePan)
    }
  }, [])

  return temporaryPan
}
