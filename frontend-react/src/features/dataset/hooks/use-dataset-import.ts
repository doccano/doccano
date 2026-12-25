import { skipToken, useMutation, useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { loadDatasetImportStatus, startDatasetImport } from '../api/dataset-import-api'
import { processImportFiles, type ImportFileQueue } from '../api/import-filepond'
import type { ImportFormat } from '../types'

type ImportRequest = {
  format: ImportFormat
  options: Record<string, string>
  files: ImportFileQueue | null
}

export function useDatasetImport(projectId: number, onStarted: () => void) {
  const { t } = useTranslation()
  const upload = useMutation({
    mutationFn: async ({ format, options, files }: ImportRequest) => {
      if (!files) throw new Error(t('dataset.importDataMessage1', 'Choose a file format.'))
      const uploadIds = await processImportFiles(files)
      return startDatasetImport(projectId, format, options, uploadIds)
    },
    onSuccess: onStarted,
  })
  const taskId = upload.data
  const task = useQuery({
    queryKey: ['dataset-import-status', taskId],
    queryFn: taskId ? ({ signal }) => loadDatasetImportStatus(taskId, signal) : skipToken,
    refetchInterval: (query) =>
      query.state.data?.ready || query.state.status === 'error' ? false : 2000,
  })
  const completed = task.data?.ready === true
  const rowErrors = task.data?.result?.error ?? []
  const success = completed && task.data?.result != null && !rowErrors.length
  const busy = upload.isPending || Boolean(taskId && !completed) || success
  const progress =
    busy && !task.isError ? (upload.isPending ? 'uploading' : 'importing') : undefined
  const statusCheckError = task.isError
    ? {
        message: task.error.message,
        checking: task.isFetching,
        retry: () => void task.refetch(),
      }
    : undefined

  return {
    start: upload.mutate,
    reset: upload.reset,
    taskId,
    busy,
    completed,
    success,
    feedback: {
      progress,
      error: upload.error?.message || task.data?.error?.text,
      statusCheckError,
      rowErrors,
    },
  }
}
