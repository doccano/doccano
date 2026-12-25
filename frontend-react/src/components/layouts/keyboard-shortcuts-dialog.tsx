import type { ComponentProps, ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogTitle } from '@/components/ui/dialog'

export function KeyboardShortcutsDialog({
  open,
  onOpenChange,
  onCloseAutoFocus,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus: ComponentProps<typeof DialogContent>['onCloseAutoFocus']
  children?: ReactNode
}) {
  const { t } = useTranslation()
  const shortcuts = [
    [t('react.previous', 'Previous'), '←'],
    [t('react.next', 'Next'), '→'],
    [t('react.first-item', 'First item'), 'Shift + ←'],
    [t('react.last-item', 'Last item'), 'Shift + →'],
    [t('react.toggle-confirmation', 'Confirm or undo confirmation'), 'Enter'],
  ]

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        showCloseButton={false}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-md"
        onCloseAutoFocus={onCloseAutoFocus}
      >
        <DialogTitle>{t('react.keyboard-shortcuts', 'Keyboard shortcuts')}</DialogTitle>
        <dl className="grid gap-2 text-sm">
          {shortcuts.map(([action, key]) => (
            <div key={key} className="flex justify-between gap-4">
              <dt>{action}</dt>
              <dd>
                <kbd className="rounded border px-1.5 py-0.5 text-xs whitespace-nowrap">{key}</kbd>
              </dd>
            </div>
          ))}
        </dl>
        {children}
        <DialogClose asChild>
          <Button type="button" variant="outline" className="justify-self-end">
            {t('generic.close', 'Close')}
          </Button>
        </DialogClose>
      </DialogContent>
    </Dialog>
  )
}
