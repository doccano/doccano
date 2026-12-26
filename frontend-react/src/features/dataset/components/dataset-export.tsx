import { useTranslation } from 'react-i18next'
import { skipToken, useMutation, useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import {
  datasetDownloadUrl,
  loadExportFormats,
  startDatasetExport,
} from '../api/dataset-export-api'
import { loadTaskStatus } from '@/lib/task-api'

export default function DatasetExport({ projectId }: { projectId: number }) {
  const { t } = useTranslation()
  const back = `/projects/${projectId}/dataset/`
  const formats = useQuery({
    queryKey: ['dataset-export-formats', projectId],
    queryFn: ({ signal }) => loadExportFormats(projectId, signal),
  })
  const [selected, setSelected] = useState('')
  const [exportApproved, setExportApproved] = useState(false)
  const format = formats.data?.find(({ name }) => name === selected)
  const prepare = useMutation({
    mutationFn: ({ format, approved }: { format: string; approved: boolean }) =>
      startDatasetExport(projectId, format, approved),
  })
  const taskId = prepare.data
  const task = useQuery({
    queryKey: ['dataset-export-status', taskId],
    queryFn: taskId ? ({ signal }) => loadTaskStatus<string>(taskId, signal) : skipToken,
    refetchInterval: (query) =>
      query.state.data?.ready || query.state.status === 'error' ? false : 1000,
  })
  const busy = prepare.isPending || Boolean(taskId && !task.data?.ready)
  const downloadHref =
    taskId && task.data?.ready && task.data.result
      ? datasetDownloadUrl(projectId, taskId)
      : undefined
  const downloadLink = useRef<HTMLAnchorElement>(null)
  const startedDownload = useRef<string>(null)

  useEffect(() => {
    if (!downloadHref || startedDownload.current === downloadHref) return
    startedDownload.current = downloadHref
    downloadLink.current?.click()
  }, [downloadHref])

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (format && !busy) prepare.mutate({ format: format.name, approved: exportApproved })
  }

  return (
    <Card className="min-w-0 self-start">
      <CardHeader>
        <h1 className="text-xl font-semibold">{t('dataset.exportDataset', 'Export dataset')}</h1>
      </CardHeader>
      <CardContent>
        {formats.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('react.loading-export-formats', 'Loading export formats…')}
          </p>
        ) : formats.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {formats.error.message}
            </p>
            <Button variant="outline" size="sm" onClick={() => void formats.refetch()}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : formats.data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {t(
              'react.no-export-formats-are-available-for-this-project',
              'No export formats are available for this project.',
            )}
          </p>
        ) : (
          <form onSubmit={submit} aria-busy={busy}>
            <fieldset disabled={busy} className="grid max-w-2xl gap-5">
              <div className="grid gap-2">
                <Label htmlFor="dataset-export-format">
                  {t('react.file-format', 'File format')}
                </Label>
                <select
                  id="dataset-export-format"
                  required
                  value={selected}
                  className="h-9 w-full rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-2 focus-visible:outline-ring"
                  onChange={(event) => {
                    setSelected(event.target.value)
                    prepare.reset()
                  }}
                >
                  <option value="">{t('dataset.importDataMessage1', 'Select a format')}</option>
                  {formats.data.map(({ name }) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>
              {format?.example.trim() && (
                <details>
                  <summary className="w-fit cursor-pointer text-sm font-medium">
                    {t('labels.importMessage1', 'Example file')}
                  </summary>
                  <pre className="mt-2 overflow-x-auto rounded-md border bg-muted p-3 text-sm">
                    <code>{format.example.trim()}</code>
                  </pre>
                </details>
              )}
              <label className="flex w-fit items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  checked={exportApproved}
                  onChange={(event) => {
                    setExportApproved(event.target.checked)
                    prepare.reset()
                  }}
                />
                {t('react.export-only-approved-documents', 'Export only approved documents')}
              </label>
            </fieldset>
            {busy && !task.isError && (
              <p role="status" className="mt-5 text-sm text-muted-foreground">
                {t('react.preparing-export', 'Preparing export…')}
              </p>
            )}
            {(prepare.isError || task.data?.error) && (
              <p role="alert" className="mt-5 text-sm text-destructive">
                {prepare.error?.message ??
                  (task.data?.error?.text ||
                    t('react.could-not-prepare-the-export', 'Could not prepare the export.'))}
              </p>
            )}
            {task.isError && (
              <div className="mt-5 flex flex-wrap items-center gap-3">
                <p role="alert" className="text-sm text-destructive">
                  {task.error.message}
                </p>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={task.isFetching}
                  onClick={() => void task.refetch()}
                >
                  {t('react.check-status-again', 'Check status again')}
                </Button>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || !format}>
                {t('generic.export', 'Export')}
              </Button>
              {downloadHref && (
                <Button asChild variant="outline">
                  <a ref={downloadLink} href={downloadHref} download>
                    {t('react.download-zip', 'Download ZIP')}
                  </a>
                </Button>
              )}
              <Button variant="ghost" asChild>
                <a href={back}>{t('react.back-to-dataset', 'Back to dataset')}</a>
              </Button>
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
