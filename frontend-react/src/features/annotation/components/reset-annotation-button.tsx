import { RotateCcw } from 'lucide-react'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import {
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'

export function ResetAnnotationButton({
  label,
  disabled,
  onConfirm,
}: {
  label: string
  disabled: boolean
  onConfirm: () => Promise<void>
}) {
  const { t } = useTranslation()
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  async function reset() {
    if (pending || disabled) return
    setPending(true)
    setFailed(false)
    try {
      await onConfirm()
      setOpen(false)
    } catch {
      setFailed(true)
    } finally {
      setPending(false)
    }
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (pending) return
        setOpen(next)
        if (next) setFailed(false)
      }}
    >
      <span className="inline-flex" title={label}>
        <AlertDialogTrigger asChild>
          <Button
            ref={trigger}
            type="button"
            variant="ghost"
            size="icon-sm"
            aria-label={label}
            disabled={disabled}
          >
            <RotateCcw aria-hidden="true" strokeWidth={1.75} />
          </Button>
        </AlertDialogTrigger>
      </span>

      <AlertDialogContent
        aria-busy={pending}
        onCloseAutoFocus={(event) => {
          if (!trigger.current?.disabled) return
          const confirm =
            trigger.current.parentElement?.parentElement?.querySelector<HTMLButtonElement>(
              '[aria-keyshortcuts="Enter"]',
            )
          if (confirm && !confirm.disabled) {
            event.preventDefault()
            confirm.focus()
          }
        }}
        className="data-[size=default]:sm:max-w-md"
      >
        <div className="grid gap-2">
          <AlertDialogTitle>{label}</AlertDialogTitle>
          <AlertDialogDescription>
            {t(
              'react.reset-annotation-description',
              'Delete all annotations from the current item?',
            )}
          </AlertDialogDescription>
        </div>
        {failed && (
          <p role="alert" className="text-sm text-destructive">
            {t('react.reset-annotation-error', 'Could not delete the annotations. Try again.')}
          </p>
        )}
        <div className="flex justify-end gap-2">
          <AlertDialogCancel type="button" disabled={pending}>
            {t('generic.cancel', 'Cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={pending || disabled}
            onClick={() => void reset()}
          >
            {pending ? t('react.deleting', 'Deleting…') : t('generic.delete', 'Delete')}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
