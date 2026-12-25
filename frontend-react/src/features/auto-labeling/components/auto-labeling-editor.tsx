import { useMutation, useQuery } from '@tanstack/react-query'
import { DialogContent, DialogTitle, DialogDescription, DialogClose } from '@/components/ui/dialog'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import type { ProjectDetails } from '@/features/projects/types'
import { getProjectTypeLabel } from '@/features/projects/utils'
import { LoginRequired } from '@/lib/api-client'
import { loadAutoLabelingTemplate, loadAutoLabelingTemplates } from '../api/auto-labeling-api'
import type { AutoLabelingConfig } from '../types'
import { autoLabelingTasksForProject } from '../utils'
import { fieldClass } from './auto-labeling-configuration-fields'
import { AutoLabelingConfigurationForm } from './auto-labeling-configuration-form'

type EditorProps = {
  project: ProjectDetails
  config?: AutoLabelingConfig
  onSaved: () => void
  onCloseAutoFocus: (event: Event) => void
}

export function AutoLabelingEditor({ project, config, onSaved, onCloseAutoFocus }: EditorProps) {
  const { t } = useTranslation()
  const tasks = autoLabelingTasksForProject(project.project_type)
  const [task, setTask] = useState(
    () => tasks.find(({ type }) => type === config?.task_type) ?? tasks[0],
  )
  const [templateName, setTemplateName] = useState(config?.model_name ?? '')
  const [selected, setSelected] = useState(Boolean(config))
  const operation = useMutation({
    mutationFn: (run: () => Promise<void>) => run(),
    onError: (error) => {
      if (error instanceof LoginRequired) window.location.replace('/auth/')
    },
  })
  const sampleKind = project.is_text_project
    ? 'text'
    : project.project_type === 'Speech2text'
      ? 'audio'
      : 'image'

  const templates = useQuery({
    queryKey: ['auto-labeling-templates', project.id, task.name],
    queryFn: ({ signal }) => loadAutoLabelingTemplates(project.id, task.name, signal),
    enabled: !config,
  })
  const template = useQuery({
    queryKey: ['auto-labeling-template', project.id, templateName],
    queryFn: ({ signal }) => loadAutoLabelingTemplate(project.id, templateName, signal),
    enabled: selected,
  })

  function keepOpenWhileBusy(event: Event) {
    if (operation.isPending) event.preventDefault()
  }

  function returnToTemplates() {
    operation.reset()
    setSelected(false)
  }

  return (
    <DialogContent
      showCloseButton={false}
      onCloseAutoFocus={onCloseAutoFocus}
      onEscapeKeyDown={keepOpenWhileBusy}
      onInteractOutside={keepOpenWhileBusy}
      className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-2xl"
    >
      <DialogTitle>
        {config
          ? t('react.auto-labeling-edit', 'Edit auto labeling configuration')
          : t('react.auto-labeling-create', 'Create auto labeling configuration')}
      </DialogTitle>
      <DialogDescription className="sr-only">
        {t(
          'react.auto-labeling-editor-description',
          'Configure and test automatic labeling for this project.',
        )}
      </DialogDescription>
      {!selected ? (
        <form
          className="grid gap-4"
          onSubmit={(event) => {
            event.preventDefault()
            if (templateName) setSelected(true)
          }}
        >
          {tasks.length > 1 && (
            <div className="grid gap-2">
              <Label htmlFor="auto-labeling-task">{t('react.auto-labeling-task', 'Task')}</Label>
              <select
                id="auto-labeling-task"
                value={task.name}
                className={fieldClass}
                onChange={(event) => {
                  const next = tasks.find(({ name }) => name === event.target.value)
                  if (next) setTask(next)
                  setTemplateName('')
                }}
              >
                {tasks.map(({ name }) => (
                  <option key={name} value={name}>
                    {getProjectTypeLabel(name, t)}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid gap-2">
            <Label htmlFor="auto-labeling-template-name">
              {t('react.auto-labeling-config-template', 'Configuration template')}
            </Label>
            <select
              id="auto-labeling-template-name"
              required
              value={templateName}
              disabled={!templates.data?.length}
              className={fieldClass}
              onChange={(event) => setTemplateName(event.target.value)}
            >
              <option value="">
                {templates.isPending
                  ? t('generic.loading', 'Loading…')
                  : t('react.auto-labeling-select-template', 'Select a template')}
              </option>
              {templates.data?.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </div>
          {templates.isError && (
            <div className="flex flex-wrap items-center gap-2">
              <p role="alert" className="text-sm text-destructive">
                {templates.error.message}
              </p>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void templates.refetch()}
              >
                {t('react.retry', 'Retry')}
              </Button>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t('generic.cancel', 'Cancel')}
              </Button>
            </DialogClose>
            <Button type="submit" disabled={!templateName}>
              {t('react.next', 'Next')}
            </Button>
          </div>
        </form>
      ) : template.data ? (
        <AutoLabelingConfigurationForm
          key={templateName}
          projectId={project.id}
          sampleKind={sampleKind}
          taskType={task.type}
          template={template.data}
          config={config}
          operation={operation}
          onBack={config ? undefined : returnToTemplates}
          onSaved={onSaved}
        />
      ) : (
        <>
          {template.isError ? (
            <p role="alert" className="text-sm text-destructive">
              {template.error.message}
            </p>
          ) : (
            <p role="status" className="text-sm text-muted-foreground">
              {t('generic.loading', 'Loading…')}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost">
                {t('generic.cancel', 'Cancel')}
              </Button>
            </DialogClose>
            {!config && (
              <Button type="button" variant="outline" onClick={() => setSelected(false)}>
                {t('react.previous', 'Previous')}
              </Button>
            )}
            {template.isError && (
              <Button type="button" onClick={() => void template.refetch()}>
                {t('react.retry', 'Retry')}
              </Button>
            )}
          </div>
        </>
      )}
    </DialogContent>
  )
}
