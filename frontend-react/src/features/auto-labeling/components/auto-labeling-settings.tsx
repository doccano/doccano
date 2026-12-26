import { autoLabelingTasksForProject } from '../utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Dialog } from '@/components/ui/dialog'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { DeleteItemsDialog } from '@/components/ui/delete-items-dialog'
import { deleteAutoLabelingConfig, loadAutoLabelingConfigs } from '../api/auto-labeling-api'
import type { AutoLabelingConfig } from '../types'
import type { ProjectDetails } from '@/features/projects/types'
import { AutoLabelingEditor } from './auto-labeling-editor'

export function AutoLabelingSettings({ project }: { project: ProjectDetails }) {
  const { t } = useTranslation()
  const client = useQueryClient()
  const [editor, setEditor] = useState<AutoLabelingConfig | 'create' | null>(null)
  const [deleting, setDeleting] = useState<AutoLabelingConfig | null>(null)
  const opener = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const title = t('react.auto-labeling', 'Auto Labeling')
  const tasks = autoLabelingTasksForProject(project.project_type)
  const queryKey = ['auto-labeling-configs', project.id]
  const configs = useQuery({
    queryKey,
    queryFn: ({ signal }) => loadAutoLabelingConfigs(project.id, signal),
  })
  const refresh = () => client.invalidateQueries({ queryKey })
  const remove = useMutation({
    mutationFn: (id: number) => deleteAutoLabelingConfig(project.id, id),
    onSuccess: (_, id) => {
      client.setQueryData<AutoLabelingConfig[]>(queryKey, (current) =>
        current?.filter((config) => config.id !== id),
      )
      void refresh()
      setDeleting(null)
    },
  })

  function restoreFocus(event: Event) {
    event.preventDefault()
    if (opener.current?.isConnected) opener.current.focus()
    else heading.current?.focus()
  }

  return (
    <Card className="min-w-0">
      <CardHeader>
        <h1 ref={heading} tabIndex={-1} className="text-xl font-semibold">
          {title}
        </h1>
      </CardHeader>
      <CardContent className="grid gap-4">
        <Dialog
          open={editor !== null}
          onOpenChange={(open) => {
            if (!open) setEditor(null)
          }}
        >
          <Button
            type="button"
            className="justify-self-start"
            disabled={!tasks.length}
            aria-haspopup="dialog"
            onClick={(event) => {
              opener.current = event.currentTarget
              setEditor('create')
            }}
          >
            <span aria-hidden="true">+</span>
            {t('generic.create', 'Create')}
          </Button>
          {editor !== null && (
            <AutoLabelingEditor
              project={project}
              config={editor === 'create' ? undefined : editor}
              onCloseAutoFocus={restoreFocus}
              onSaved={() => {
                void refresh()
                setEditor(null)
              }}
            />
          )}
        </Dialog>
        {!tasks.length && (
          <p className="text-sm text-muted-foreground">
            {t(
              'react.auto-labeling-unsupported',
              'Auto labeling is unavailable for this project type.',
            )}
          </p>
        )}
        {configs.isPending ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('generic.loading', 'Loading…')}
          </p>
        ) : configs.isError ? (
          <div className="flex flex-wrap items-center gap-3">
            <p role="alert" className="text-sm text-destructive">
              {configs.error.message}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void configs.refetch()}
            >
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : configs.data.length ? (
          <div className="overflow-x-auto rounded-md border">
            <table aria-label={title} className="w-full text-left text-sm">
              <thead className="bg-muted">
                <tr>
                  <th scope="col" className="w-full px-4 py-3">
                    {t('react.auto-labeling-model', 'Model name')}
                  </th>
                  <th scope="col" className="px-4 py-3">
                    <span className="sr-only">{t('dataset.actions', 'Actions')}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {configs.data.map((config) => (
                  <tr key={config.id} className="border-t">
                    <th scope="row" className="px-4 py-2 font-normal wrap-anywhere">
                      {config.model_name}
                    </th>
                    <td className="px-4 py-2">
                      <div className="flex gap-2">
                        {tasks.some(({ type }) => type === config.task_type) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            aria-haspopup="dialog"
                            onClick={(event) => {
                              opener.current = event.currentTarget
                              setEditor(config)
                            }}
                          >
                            {t('generic.edit', 'Edit')}
                          </Button>
                        )}
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-haspopup="dialog"
                          className="text-destructive"
                          onClick={(event) => {
                            opener.current = event.currentTarget
                            remove.reset()
                            setDeleting(config)
                          }}
                        >
                          {t('generic.delete', 'Delete')}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          tasks.length > 0 && (
            <p className="text-sm text-muted-foreground">
              {t('react.auto-labeling-empty', 'No auto labeling configurations.')}
            </p>
          )
        )}
        <DeleteItemsDialog
          items={deleting ? [{ id: deleting.id, name: deleting.model_name }] : []}
          itemType="configuration"
          open={deleting !== null}
          isDeleting={remove.isPending}
          hasError={remove.isError}
          onOpenChange={(open) => {
            if (!open && !remove.isPending) setDeleting(null)
          }}
          onCloseAutoFocus={restoreFocus}
          onConfirm={() => {
            if (deleting && !remove.isPending) remove.mutate(deleting.id)
          }}
        />
      </CardContent>
    </Card>
  )
}
