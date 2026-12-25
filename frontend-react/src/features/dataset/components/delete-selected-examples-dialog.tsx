import { useTranslation } from 'react-i18next'
import { DatasetConfirmDialog, type DatasetConfirmDialogProps } from './dataset-confirm-dialog'

export function DeleteSelectedExamplesDialog({
  selectedCount,
  ...props
}: DatasetConfirmDialogProps & { selectedCount: number }) {
  const { t } = useTranslation()
  return (
    <DatasetConfirmDialog
      {...props}
      title={t('react.delete-selected-examples', 'Delete selected examples?')}
      description={t(
        'react.the-selected-examples-will-be-permanently-deleted',
        'The selected examples will be permanently deleted.',
      )}
      confirmLabel={t('generic.delete', 'Delete')}
    >
      <p className="text-sm">
        {selectedCount} {t('react.selected', 'selected')}
      </p>
    </DatasetConfirmDialog>
  )
}
