import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { Label, Menu } from './types'

export function LabelMenu({
  menu,
  labels,
  busy,
  onChoose,
  onDelete,
  onClose,
}: {
  menu: Menu
  labels: Label[]
  busy: boolean
  onChoose: (label: number) => void
  onDelete: () => void
  onClose: () => void
}) {
  const { t } = useTranslation()
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    menuRef.current?.querySelector('button')?.focus({ preventScroll: true })
    function outside(event: PointerEvent) {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) onClose()
    }
    function escape(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', escape)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', escape)
    }
  }, [menu, onClose])

  return createPortal(
    <div
      ref={menuRef}
      role="dialog"
      aria-label={t('react.annotation-labels', 'Annotation labels')}
      className="fixed z-50 grid max-h-[50vh] w-52 gap-1 overflow-auto rounded-md border bg-card p-2 shadow-md"
      style={{
        left: Math.max(4, Math.min(menu.x, window.innerWidth - 212)),
        top: menu.y > window.innerHeight / 2 ? menu.y - 4 : menu.y + 4,
        transform: menu.y > window.innerHeight / 2 ? 'translateY(-100%)' : undefined,
      }}
    >
      {labels.map((label) => (
        <Button
          key={label.id}
          type="button"
          size="sm"
          variant="ghost"
          disabled={busy}
          className="justify-start whitespace-normal"
          aria-pressed={'current' in menu ? menu.current === label.id : undefined}
          onClick={() => onChoose(label.id)}
        >
          {label.text}
        </Button>
      ))}
      {'id' in menu && (
        <Button
          type="button"
          size="sm"
          variant="ghost"
          className="justify-start text-destructive"
          disabled={busy}
          onClick={onDelete}
        >
          {t('generic.delete', 'Delete')}
        </Button>
      )}
      <Button type="button" size="sm" variant="ghost" onClick={onClose}>
        {t('generic.cancel', 'Cancel')}
      </Button>
    </div>,
    document.body,
  )
}
