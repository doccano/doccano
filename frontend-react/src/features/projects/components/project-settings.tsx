import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supportsProjectLabels } from '../utils'
import { projectDetailsKey, updateProjectSettings } from '../api/projects-api'
import type { ProjectDetails, ProjectSettingsPatch } from '../types'
import { LoginRequired } from '@/lib/api-client'

export function ProjectSettings({ project }: { project: ProjectDetails }) {
  const { t } = useTranslation()
  const options = [
    { name: 'random_order', label: t('overview.randomizeDocOrder', 'Randomize document order') },
    {
      name: 'collaborative_annotation',
      label: t('overview.shareAnnotations', 'Share annotations with other members'),
    },
    {
      name: 'allow_member_to_create_label_type',
      label: t(
        'react.allow-project-members-to-create-label-types',
        'Allow project members to create label types',
      ),
    },
  ] as const
  const queryClient = useQueryClient()
  const savedTags = [...new Set(project.tags.map(({ text }) => text))]
  const [editing, setEditing] = useState(false)
  const [draftTags, setDraftTags] = useState<string[] | null>(null)
  const [tag, setTag] = useState('')
  const [validationError, setValidationError] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)
  const save = useMutation({
    mutationFn: (patch: ProjectSettingsPatch) => updateProjectSettings(project.id, patch),
    onSuccess: (updated) => {
      queryClient.setQueryData<{ project: ProjectDetails; isProjectAdmin: boolean }>(
        projectDetailsKey(project.id),
        (current) => current && { ...current, project: updated },
      )
      setDraftTags(null)
      setTag('')
      setEditing(false)
    },
    onError: (error) => {
      if (error instanceof LoginRequired) window.location.replace('/auth/')
    },
  })
  const visibleOptions = options.filter(
    ({ name }) =>
      name !== 'allow_member_to_create_label_type' || supportsProjectLabels(project.project_type),
  )
  const tags = draftTags ?? savedTags

  useEffect(() => {
    if (editing) nameInput.current?.focus()
  }, [editing])

  function addTag() {
    const text = tag.trim()
    if (text && !tags.includes(text)) setDraftTags([...tags, text])
    setTag('')
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!editing || save.isPending) return

    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const description = String(fields.get('description') ?? '')
    if (!name || (!description.trim() && description !== project.description)) {
      setValidationError('Enter a project name and description.')
      return
    }

    setValidationError('')
    const nextTags = [...new Set(tag.trim() ? [...tags, tag.trim()] : tags)]
    const patch: ProjectSettingsPatch = {}
    if (name !== project.name) patch.name = name
    if (description !== project.description) patch.description = description
    for (const { name: option } of visibleOptions) {
      if (fields.has(option) !== project[option]) patch[option] = fields.has(option)
    }
    if (
      nextTags.length !== savedTags.length ||
      nextTags.some((text) => !savedTags.includes(text))
    ) {
      patch.tag_names = nextTags
    }

    if (Object.keys(patch).length) save.mutate(patch)
    else {
      setTag('')
      setEditing(false)
    }
  }

  return (
    <Card className="min-w-0 self-start">
      <CardHeader>
        <h1 className="text-xl font-semibold">{t('settings.title', 'Settings')}</h1>
      </CardHeader>
      <CardContent>
        <form id="project-settings-form" onSubmit={submit} aria-busy={save.isPending}>
          <fieldset
            key={editing ? 'editing' : project.updated_at}
            disabled={!editing || save.isPending}
            className="grid max-w-3xl gap-5"
          >
            <legend className="mb-4 border-b pb-2 font-semibold">
              {t('react.project', 'Project')}
            </legend>
            <div className="grid gap-2">
              <Label htmlFor="settings-project-name">
                {t('overview.projectName', 'Project name')}
              </Label>
              <Input
                ref={nameInput}
                id="settings-project-name"
                name="name"
                defaultValue={project.name}
                required
                maxLength={100}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="settings-project-description">
                {t('generic.description', 'Description')}
              </Label>
              <textarea
                id="settings-project-description"
                name="description"
                defaultValue={project.description}
                rows={3}
                className="min-h-20 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="grid gap-2">
              {editing ? (
                <Label htmlFor="settings-project-tag">{t('react.tags', 'Tags')}</Label>
              ) : (
                <span className="text-sm font-medium">{t('react.tags', 'Tags')}</span>
              )}
              {tags.length > 0 ? (
                <ul className="flex flex-wrap gap-2" role="list">
                  {tags.map((text) => (
                    <li
                      key={text}
                      className="flex min-w-0 items-center gap-1 rounded-full border px-3 py-1 text-sm"
                    >
                      <span className="wrap-anywhere">{text}</span>
                      {editing && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          className="rounded-full"
                          aria-label={`Remove tag ${text}`}
                          onClick={() => setDraftTags(tags.filter((item) => item !== text))}
                        >
                          ×
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                !editing && (
                  <p className="text-sm text-muted-foreground">{t('react.no-tags', 'No tags')}</p>
                )
              )}
              {editing && (
                <div className="flex gap-2">
                  <Input
                    id="settings-project-tag"
                    value={tag}
                    onChange={(event) => setTag(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        if (!event.nativeEvent.isComposing) addTag()
                      }
                    }}
                  />
                  <Button type="button" variant="outline" onClick={addTag} disabled={!tag.trim()}>
                    {t('react.add-tag', 'Add tag')}
                  </Button>
                </div>
              )}
            </div>
            <fieldset className="grid gap-3">
              <legend className="mb-3 text-sm font-semibold">
                {t('react.annotation-options', 'Annotation options')}
              </legend>
              {visibleOptions.map(({ name, label }) => (
                <label key={name} className="flex w-fit items-start gap-2 text-sm">
                  <input
                    type="checkbox"
                    name={name}
                    defaultChecked={project[name]}
                    className="mt-0.5 size-4 accent-primary"
                  />
                  {label}
                </label>
              ))}
            </fieldset>
          </fieldset>
        </form>
      </CardContent>
      <CardFooter className="flex-col items-start gap-3 pt-4">
        {(validationError || save.isError) && (
          <p role="alert" className="text-sm text-destructive">
            {validationError || save.error?.message}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          {editing ? (
            <>
              <Button
                key="save"
                type="submit"
                form="project-settings-form"
                disabled={save.isPending}
              >
                {save.isPending ? t('react.saving', 'Saving…') : t('generic.save', 'Save')}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={save.isPending}
                onClick={() => {
                  setDraftTags(null)
                  setTag('')
                  setValidationError('')
                  save.reset()
                  setEditing(false)
                }}
              >
                {t('generic.cancel', 'Cancel')}
              </Button>
            </>
          ) : (
            <Button
              key="edit"
              type="button"
              onClick={(event) => {
                event.preventDefault()
                save.reset()
                setEditing(true)
              }}
            >
              {t('generic.edit', 'Edit')}
            </Button>
          )}
        </div>
      </CardFooter>
    </Card>
  )
}
