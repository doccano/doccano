import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import type { ReactNode } from 'react'

export type DatasetConfirmDialogProps = {
  busy: boolean
  error: boolean
  close: () => void
  restoreFocus: () => void
  confirm: () => void
}

export function DatasetConfirmDialog({
  title,
  description,
  confirmLabel,
  children,
  busy,
  error,
  close,
  restoreFocus,
  confirm,
}: DatasetConfirmDialogProps & {
  title: string
  description: string
  confirmLabel: string
  children?: ReactNode
}) {
  const { t } = useTranslation()
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) close()
      }}
    >
      <AlertDialogContent
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto"
      >
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (!busy) confirm()
          }}
        >
          <div className="grid gap-2">
            <AlertDialogTitle>{title}</AlertDialogTitle>
            <AlertDialogDescription>{description}</AlertDialogDescription>
            {children}
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {t('react.the-operation-failed-try-again', 'The operation failed. Try again.')}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <AlertDialogCancel type="button" disabled={busy}>
              {t('generic.cancel', 'Cancel')}
            </AlertDialogCancel>
            <Button type="submit" variant="destructive" disabled={busy}>
              {busy ? t('react.working', 'Working…') : confirmLabel}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  )
}
