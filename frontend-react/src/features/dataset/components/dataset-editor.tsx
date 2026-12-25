import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { loadExample, updateExampleText } from '../api/dataset-api'

export default function DatasetEditor({
  projectId,
  exampleId,
}: {
  projectId: number
  exampleId: string
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<string>()
  const back = `/projects/${projectId}/dataset/${window.location.search}`
  const example = useQuery({
    queryKey: ['dataset-example', projectId, exampleId],
    queryFn: ({ signal }) => loadExample(projectId, exampleId, signal),
  })
  const save = useMutation({
    mutationFn: (text: string) => updateExampleText(projectId, exampleId, text),
    onSuccess: () => window.location.replace(back),
  })
  const original = example.data?.text ?? ''
  const text = draft ?? original
  const cancel = (label: string) => (
    <Button asChild variant="ghost">
      <a href={back}>{label}</a>
    </Button>
  )

  return (
    <Card className="min-w-0 self-start">
      <CardHeader>
        <h1 className="text-xl font-semibold">{t('react.edit-dataset-text', 'Edit text')}</h1>
      </CardHeader>
      <CardContent>
        {example.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('generic.loading', 'Loading…')}
          </p>
        ) : example.isError ? (
          <div className="grid gap-4">
            <p role="alert" className="text-sm text-destructive">
              {example.error.message}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={() => void example.refetch()}>
                {t('react.retry', 'Retry')}
              </Button>
              {cancel(t('react.back-to-dataset', 'Back to dataset'))}
            </div>
          </div>
        ) : (
          <form
            className="grid gap-5"
            onSubmit={(event) => {
              event.preventDefault()
              if (!save.isPending && text.trim() && text !== original) save.mutate(text)
            }}
          >
            <div className="grid gap-2">
              <Label htmlFor="dataset-example-text">{t('dataset.text', 'Text')}</Label>
              <textarea
                id="dataset-example-text"
                value={text}
                required
                rows={8}
                disabled={save.isPending}
                onChange={(event) => setDraft(event.target.value)}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            {save.isError && (
              <p role="alert" className="text-sm text-destructive">
                {save.error.message}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={save.isPending || !text.trim() || text === original}>
                {save.isPending ? t('react.saving', 'Saving…') : t('generic.save', 'Save')}
              </Button>
              {save.isPending ? (
                <Button type="button" variant="ghost" disabled>
                  {t('generic.cancel', 'Cancel')}
                </Button>
              ) : (
                cancel(t('generic.cancel', 'Cancel'))
              )}
            </div>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
