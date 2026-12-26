import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { useDatasetImport } from '../hooks/use-dataset-import'

export function DatasetImportFeedback({
  progress,
  error,
  statusCheckError,
  rowErrors,
}: ReturnType<typeof useDatasetImport>['feedback']) {
  const { t } = useTranslation()

  return (
    <>
      {progress && (
        <p role="status" className="mt-5 text-sm text-muted-foreground">
          {progress === 'uploading'
            ? t('react.uploading-files', 'Uploading files…')
            : t('react.importing-dataset', 'Importing dataset…')}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-5 text-sm text-destructive">
          {error}
        </p>
      )}
      {statusCheckError && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-sm text-destructive">
            {statusCheckError.message}
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={statusCheckError.checking}
            onClick={statusCheckError.retry}
          >
            {t('react.check-status-again', 'Check status again')}
          </Button>
        </div>
      )}
      {rowErrors.length > 0 && (
        <div className="mt-5 grid gap-2">
          <p role="alert" className="text-sm text-destructive">
            {t(
              'react.some-records-could-not-be-imported-check-the-dataset-before-uploading-corrected-files',
              'Some records could not be imported. Check the dataset before uploading corrected files.',
            )}
          </p>
          <div className="overflow-x-auto rounded-md border">
            <table
              className="w-full text-left text-sm"
              aria-label={t('react.import-errors', 'Import errors')}
            >
              <thead className="bg-muted">
                <tr>
                  <th scope="col" className="p-3">
                    {t('react.filename', 'Filename')}
                  </th>
                  <th scope="col" className="p-3">
                    {t('react.line', 'Line')}
                  </th>
                  <th scope="col" className="p-3">
                    {t('comments.message', 'Message')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {rowErrors.map(({ filename, line, message }, index) => (
                  <tr key={index} className="border-t">
                    <td className="p-3">{filename ?? '—'}</td>
                    <td className="p-3">{line != null && line >= 0 ? line : '—'}</td>
                    <td className="p-3 wrap-anywhere">{message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  )
}
