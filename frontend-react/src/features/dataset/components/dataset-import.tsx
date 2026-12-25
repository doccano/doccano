import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { FilePond, registerPlugin } from 'react-filepond'
import validateFileType from 'filepond-plugin-file-validate-type'
import 'filepond/dist/filepond.min.css'
import './dataset-import.css'
import { filePondLocales, importFileServer } from '../api/import-filepond'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { loadImportFormats } from '../api/dataset-import-api'
import { useDatasetImport } from '../hooks/use-dataset-import'
import { DatasetImportFields } from './dataset-import-fields'
import { DatasetImportFeedback } from './dataset-import-feedback'

registerPlugin(validateFileType)

export default function DatasetImport({ projectId }: { projectId: number }) {
  const { t, i18n } = useTranslation()
  const back = `/projects/${projectId}/dataset/`
  const formats = useQuery({
    queryKey: ['dataset-import-formats', projectId],
    queryFn: ({ signal }) => loadImportFormats(projectId, signal),
  })
  const [selected, setSelected] = useState('')
  const [options, setOptions] = useState<Record<string, string>>({})
  const [fileCount, setFileCount] = useState(0)
  const pond = useRef<FilePond>(null)
  const format = formats.data?.find(({ display_name }) => display_name === selected)
  const transfer = useDatasetImport(projectId, () => setFileCount(0))
  const { busy, completed, taskId, success } = transfer
  const accept = format?.accept_types
    .split(',')
    .map((value) => value.trim())
    .filter((value) => value && value !== '*')
  useEffect(() => {
    if (success) window.location.assign(back)
  }, [back, success])

  function selectFormat(name: string) {
    const next = formats.data?.find(({ display_name }) => display_name === name)
    setSelected(name)
    pond.current?.removeFiles({ revert: true })
    setFileCount(0)
    setOptions(
      Object.fromEntries(
        Object.entries(next?.properties ?? {}).map(([key, field]) => [key, field.default]),
      ),
    )
    transfer.reset()
  }

  function changeOption(name: string, value: string) {
    setOptions((current) => ({ ...current, [name]: value }))
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!busy && format && fileCount) transfer.start({ format, options, files: pond.current })
  }

  return (
    <Card className="min-w-0 self-start">
      <CardHeader>
        <h1 className="text-xl font-semibold">{t('dataset.importDataset', 'Import dataset')}</h1>
      </CardHeader>
      <CardContent>
        {formats.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('react.loading-file-formats', 'Loading file formats…')}
          </p>
        ) : formats.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-file-formats', 'Could not load file formats.')}
            </p>
            <Button variant="outline" size="sm" onClick={() => void formats.refetch()}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} aria-busy={busy}>
            <fieldset disabled={busy} className="grid max-w-2xl gap-5">
              <DatasetImportFields
                formats={formats.data}
                selected={selected}
                format={format}
                options={options}
                onFormatChange={selectFormat}
                onOptionChange={changeOption}
              />
              {format && (
                <div className="dataset-import-files grid gap-2">
                  <Label htmlFor="dataset-import-files">
                    {t('dataset.importDataMessage2', 'Files')}
                  </Label>
                  <FilePond
                    key={`${selected}:${taskId ?? ''}`}
                    ref={pond}
                    id="dataset-import-files"
                    {...filePondLocales[i18n.resolvedLanguage ?? 'en']}
                    allowMultiple
                    instantUpload={false}
                    allowProcess={false}
                    credits={false}
                    allowBrowse={!busy}
                    allowDrop={!busy}
                    allowPaste={!busy}
                    allowRemove={!busy}
                    allowRevert={!busy}
                    allowFileTypeValidation={Boolean(accept?.length)}
                    acceptedFileTypes={accept}
                    server={importFileServer}
                    onupdatefiles={(files) => setFileCount(files.length)}
                  />
                </div>
              )}
            </fieldset>
            <DatasetImportFeedback {...transfer.feedback} />
            <div className="mt-6 flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || !fileCount}>
                {t('generic.import', 'Import')}
              </Button>
              {!busy && (
                <Button variant="ghost" asChild>
                  <a href={back}>
                    {completed
                      ? t('react.back-to-dataset', 'Back to dataset')
                      : t('generic.cancel', 'Cancel')}
                  </a>
                </Button>
              )}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
