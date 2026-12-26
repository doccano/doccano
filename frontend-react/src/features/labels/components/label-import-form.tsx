import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { importProjectLabels } from '../api/labels-api'
import type { LabelKind } from '@/features/projects/types'
import { labelPageUrl } from '../utils'

const example = JSON.stringify(
  [
    {
      text: 'Priority',
      prefix_key: null,
      suffix_key: 'p',
      background_color: '#73D8FF',
      text_color: '#000000',
    },
  ],
  null,
  2,
)

export function LabelImportForm({ projectId, kind }: { projectId: number; kind: LabelKind }) {
  const { t } = useTranslation()
  const [file, setFile] = useState<File>()
  const back = labelPageUrl(projectId, kind)
  const upload = useMutation({
    mutationFn: (file: File) => importProjectLabels(projectId, kind, file),
    onSuccess: () => window.location.assign(back),
  })
  const busy = upload.isPending || upload.isSuccess

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (file && !busy) upload.mutate(file)
  }

  return (
    <Card>
      <CardHeader>
        <h1 className="text-xl font-semibold">{t('labels.importLabels', 'Import labels')}</h1>
        <p className="text-sm text-muted-foreground">
          {t('react.label-import-instructions', {
            defaultValue:
              'Choose a JSON file containing {kind} labels. You can use a file exported from doccano.',
            kind: t(`react.${kind}`, kind),
          })}
        </p>
      </CardHeader>
      <CardContent>
        <form method="post" onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy} className="grid max-w-xl gap-5">
            <details>
              <summary className="w-fit cursor-pointer text-sm font-medium">
                {t('react.example-json', 'Example JSON')}
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-md border bg-muted p-3 text-sm">
                <code>{example}</code>
              </pre>
            </details>
            <div className="grid gap-2">
              <Label htmlFor="label-import-file">{t('react.json-file', 'JSON file')}</Label>
              <Input
                id="label-import-file"
                type="file"
                accept=".json,application/json"
                required
                onChange={(event) => {
                  setFile(event.target.files?.[0])
                  upload.reset()
                }}
              />
            </div>
            {upload.isError && (
              <p role="alert" className="text-sm text-destructive">
                {upload.error.message}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={!file}>
                {busy ? t('react.importing', 'Importing…') : 'Import'}
              </Button>
              {!busy && (
                <Button asChild variant="ghost">
                  <a href={back}>{t('generic.cancel', 'Cancel')}</a>
                </Button>
              )}
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  )
}
