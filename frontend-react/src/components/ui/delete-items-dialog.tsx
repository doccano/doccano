import { useTranslation } from 'react-i18next'
import type { ComponentProps, ReactElement } from 'react'
import {
  AlertDialogContent,
  AlertDialog,
  AlertDialogTrigger,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
} from '@/components/ui/alert-dialog'
import { Button } from './button'

type DeleteItemsDialogProps = {
  trigger?: ReactElement
  items: { id: number; name: string }[]
  itemType: 'project' | 'label' | 'member' | 'comment' | 'configuration'
  open: boolean
  onOpenChange: (open: boolean) => void
  onCloseAutoFocus: ComponentProps<typeof AlertDialogContent>['onCloseAutoFocus']
  onConfirm: () => void
  isDeleting: boolean
  hasError: boolean
}

export function DeleteItemsDialog({
  trigger,
  items,
  itemType,
  open,
  onOpenChange,
  onCloseAutoFocus,
  onConfirm,
  isDeleting,
  hasError,
}: DeleteItemsDialogProps) {
  const { t } = useTranslation()
  const plural = items.length !== 1
  const subject = plural ? itemType + 's' : itemType
  const removingMembers = itemType === 'member'
  const item = t(`react.item-${subject}`, subject)

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      {trigger && <AlertDialogTrigger asChild>{trigger}</AlertDialogTrigger>}

      <AlertDialogContent
        onCloseAutoFocus={onCloseAutoFocus}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto data-[size=default]:sm:max-w-md"
      >
        <div className="grid gap-2">
          <AlertDialogTitle>
            {removingMembers
              ? t('react.confirm-remove-items', { defaultValue: 'Remove {item}?', item })
              : t('react.confirm-delete-items', { defaultValue: 'Delete {item}?', item })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {removingMembers
              ? t('react.remove-items-description', {
                  defaultValue: 'The selected {item} will be removed from the project.',
                  item,
                })
              : t('react.delete-items-description', {
                  defaultValue: 'The selected {item} will be permanently deleted.',
                  item,
                })}
          </AlertDialogDescription>
        </div>
        <ul
          className="max-h-48 list-disc overflow-y-auto rounded-md bg-muted py-2 pr-3 pl-8 text-sm"
          role="list"
        >
          {items.map(({ id, name }) => (
            <li key={id} className="py-1 wrap-anywhere">
              {name}
            </li>
          ))}
        </ul>
        {hasError && (
          <p role="alert" className="text-sm text-destructive">
            {t('react.delete-items-error', {
              defaultValue: 'Could not remove the selected {item}. Try again.',
              item,
            })}
          </p>
        )}
        <div className="flex flex-wrap justify-end gap-2">
          <AlertDialogCancel type="button" disabled={isDeleting}>
            {t('generic.cancel', 'Cancel')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            disabled={isDeleting || items.length === 0}
            onClick={onConfirm}
          >
            {removingMembers
              ? isDeleting
                ? t('react.removing', 'Removing…')
                : t('react.remove', 'Remove')
              : isDeleting
                ? t('react.deleting', 'Deleting…')
                : t('generic.delete', 'Delete')}
          </Button>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  )
}
