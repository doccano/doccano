import { useTranslation } from 'react-i18next'
import { DatasetConfirmDialog, type DatasetConfirmDialogProps } from './dataset-confirm-dialog'

export function ResetAssignmentsDialog(props: DatasetConfirmDialogProps) {
  const { t } = useTranslation()
  return (
    <DatasetConfirmDialog
      {...props}
      title={t('react.confirm-reset-assignments', 'Reset assignments?')}
      description={t(
        'react.this-will-remove-all-assignments-for-this-project-the-examples-themselves-will-remain',
        'This will remove all assignments for this project. The examples themselves will remain.',
      )}
      confirmLabel={t('react.reset-assignments', 'Reset assignments')}
    />
  )
}
