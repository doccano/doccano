import { datasetQueryKey } from '@/features/dataset/api/dataset-api'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { changeAnnotation, changeTextAnnotation, loadTextAnnotations } from '../api/annotation-api'
import { annotationQueryOptions } from '../api/annotation-queries'
import type { TextAnnotation, TextAnnotationChange } from '../types'
import type { ProjectDetails } from '@/features/projects/types'
import { AnnotationWorkspace } from './annotation-workspace'
import { useAutoLabeling } from '../hooks/use-auto-labeling'
import { ResetAnnotationButton } from './reset-annotation-button'
import { useAnnotationDocuments } from '../hooks/use-annotation-documents'

const textareaClass =
  'min-h-20 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring'

export default function TextResponses({
  project,
  username,
}: {
  project: ProjectDetails
  username: string
}) {
  const { t } = useTranslation()
  const { media, entry, entries } =
    project.project_type === 'Speech2text'
      ? ({ media: 'audio', entry: 'transcript', entries: 'Transcripts' } as const)
      : project.project_type === 'ImageCaptioning'
        ? ({ media: 'image', entry: 'caption', entries: 'Captions' } as const)
        : ({ media: 'text', entry: 'response', entries: 'Responses' } as const)
  const heading = t(`react.${entry}-heading`, entries)
  const editorLabels = {
    empty: t(`react.${entry}-empty`, `No ${entries.toLowerCase()} yet.`),
    edit: t(`react.${entry}-edit`, `Edit ${entry}`),
    newEntry: t(`react.${entry}-new`, `New ${entry}`),
    add: t(`react.${entry}-add`, `Add ${entry}`),
  }
  const textOptions = (id: number | undefined) =>
    annotationQueryOptions('text-annotations', project.id, id, loadTextAnnotations)
  const workspace = useAnnotationDocuments(project.id, (client, id) =>
    client.fetchQuery(textOptions(id)),
  )
  const client = useQueryClient()
  const exampleId = workspace.example?.id
  const texts = useQuery({
    ...textOptions(exampleId),
    staleTime: workspace.annotationStaleTime,
  })
  const mutation = useMutation({
    mutationFn: ({
      id,
      change,
    }: {
      id: number
      change: TextAnnotationChange | { action: 'confirm' }
    }) =>
      change.action === 'confirm'
        ? changeAnnotation(project.id, id, change)
        : changeTextAnnotation(project.id, id, change),
    onSettled: async (_, __, { id, change }) => {
      if (change.action === 'confirm') {
        await Promise.all([
          workspace.refreshConfirmation(),
          client.invalidateQueries({ queryKey: datasetQueryKey(project.id) }),
          client.invalidateQueries({ queryKey: ['project-metrics', project.id] }),
        ])
      } else {
        await client.invalidateQueries({ queryKey: ['text-annotations', project.id, id] })
      }
    },
  })
  const autoLabeling = useAutoLabeling(workspace, project.project_type, mutation.isPending)
  const busy = workspace.navigation.isPending || mutation.isPending || autoLabeling.busy
  const count = texts.data?.length ?? 0

  return (
    <AnnotationWorkspace
      username={username}
      media={media}
      guideline={project.guideline}
      workspace={workspace}
      autoLabeling={autoLabeling}
      busy={busy}
      error={mutation.error?.message}
      onNavigate={mutation.reset}
      onConfirm={() => {
        if (exampleId !== undefined)
          mutation.mutate({ id: exampleId, change: { action: 'confirm' } })
      }}
      actions={
        <ResetAnnotationButton
          label={t(`react.${entry}-clear`, `Clear ${entries.toLowerCase()}`)}
          disabled={busy || texts.isError || !count}
          onConfirm={async () => {
            if (exampleId !== undefined)
              await mutation.mutateAsync({ id: exampleId, change: { action: 'clear' } })
          }}
        />
      }
    >
      <section className="grid gap-4 border-t p-4 sm:p-6" aria-label={heading}>
        <h2 className="font-semibold">{heading}</h2>
        {texts.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {t(`react.${entry}-load-error`, `Could not load ${entries.toLowerCase()}.`)}
            </p>
            <Button variant="outline" size="sm" onClick={() => void texts.refetch()}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : texts.isPending || exampleId === undefined ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t(`react.${entry}-loading`, `Loading ${entries.toLowerCase()}…`)}
          </p>
        ) : (
          <ResponseEditor
            key={exampleId}
            items={texts.data}
            busy={busy}
            labels={editorLabels}
            save={(change) => mutation.mutateAsync({ id: exampleId, change })}
          />
        )}
      </section>
    </AnnotationWorkspace>
  )
}

function ResponseEditor({
  items,
  busy,
  save,
  labels,
}: {
  labels: { empty: string; edit: string; newEntry: string; add: string }
  items: TextAnnotation[]
  busy: boolean
  save: (change: TextAnnotationChange) => Promise<void>
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState('')
  const [editing, setEditing] = useState<TextAnnotation>()
  const activeEdit = items.some(({ id }) => id === editing?.id) ? editing : undefined

  async function add(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !draft.trim()) return
    try {
      await save({ action: 'add', text: draft })
      setDraft('')
    } catch {
      // The workspace displays the mutation error and the draft stays editable.
    }
  }

  async function update(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy || !activeEdit?.text.trim()) return
    try {
      await save({ action: 'update', id: activeEdit.id, text: activeEdit.text })
      setEditing(undefined)
    } catch {
      // The workspace displays the mutation error and the draft stays editable.
    }
  }

  return (
    <>
      {items.length === 0 && <p className="text-sm text-muted-foreground">{labels.empty}</p>}
      {items.length > 0 && (
        <ul className="grid gap-2" role="list">
          {items.map(({ id, text }) => (
            <li key={id} className="rounded-md border p-3">
              {activeEdit?.id === id ? (
                <form className="grid gap-2" onSubmit={update}>
                  <Label htmlFor="annotation-edit-response">{labels.edit}</Label>
                  <textarea
                    id="annotation-edit-response"
                    className={textareaClass}
                    rows={3}
                    disabled={busy}
                    value={activeEdit.text}
                    onChange={(event) => setEditing({ id, text: event.target.value })}
                  />
                  <div className="flex flex-wrap gap-2">
                    <Button type="submit" size="sm" disabled={busy || !activeEdit.text.trim()}>
                      {t('generic.save', 'Save')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setEditing(undefined)}
                    >
                      {t('generic.cancel', 'Cancel')}
                    </Button>
                  </div>
                </form>
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="min-w-0 flex-1 whitespace-pre-wrap wrap-anywhere">{text}</p>
                  <div className="flex gap-1">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={busy}
                      onClick={() => setEditing({ id, text })}
                    >
                      {t('generic.edit', 'Edit')}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      disabled={busy}
                      onClick={() => {
                        void save({ action: 'remove', id }).catch(() => {})
                      }}
                    >
                      {t('generic.delete', 'Delete')}
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      <form className="grid gap-2" onSubmit={add}>
        <Label htmlFor="annotation-new-response">{labels.newEntry}</Label>
        <textarea
          id="annotation-new-response"
          rows={3}
          className={textareaClass}
          disabled={busy}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
        />
        <Button
          type="submit"
          size="sm"
          className="justify-self-start"
          disabled={busy || !draft.trim()}
        >
          {labels.add}
        </Button>
      </form>
    </>
  )
}
