import { useTranslation } from 'react-i18next'
import { DatasetConfirmDialog, type DatasetConfirmDialogProps } from './dataset-confirm-dialog'

export function DeleteDatasetDialog(props: DatasetConfirmDialogProps) {
  const { t } = useTranslation()
  return (
    <DatasetConfirmDialog
      {...props}
      title={t('react.confirm-delete-dataset', 'Delete dataset?')}
      description={t(
        'react.this-will-permanently-delete-every-example-in-this-project-including-examples-outside-the-current-filters',
        'This will permanently delete every example in this project, including examples outside the current filters.',
      )}
      confirmLabel={t('react.delete-dataset', 'Delete dataset')}
    />
  )
}
