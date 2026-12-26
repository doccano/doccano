import { useTranslation } from 'react-i18next'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import type { SubmitEvent } from 'react'
import overlappingSpans from '@/assets/project/creation.gif'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { supportsProjectLabels } from '../utils'
import type { ProjectType } from '../types'
import { createProject } from '../api/projects-api'
import { LoginRequired } from '@/lib/api-client'
import { ProjectTypeField } from './project-type-field'

function ProjectOption({ name, label }: { name: string; label: string }) {
  return (
    <label className="flex w-fit items-start gap-2 text-sm">
      <input type="checkbox" name={name} className="mt-0.5 size-4 accent-primary" />
      {label}
    </label>
  )
}

export function CreateProjectForm() {
  const { t } = useTranslation()
  const [type, setType] = useState<ProjectType>('DocumentClassification')
  const [tags, setTags] = useState<string[]>([])
  const [tag, setTag] = useState('')
  const [validationError, setValidationError] = useState('')
  const create = useMutation({
    mutationFn: createProject,
    onSuccess: ({ id }) => window.location.assign(`/projects/${id}/`),
    onError: (error) => {
      if (error instanceof LoginRequired) window.location.replace('/auth/')
    },
  })
  const busy = create.isPending || create.isSuccess
  const classification = type === 'DocumentClassification' || type === 'ImageClassification'
  const sequence = type === 'SequenceLabeling'
  const supportsLabelTypes = supportsProjectLabels(type)

  function addTag() {
    const text = tag.trim()
    if (text && !tags.includes(text)) setTags([...tags, text])
    setTag('')
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return

    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    const description = String(fields.get('description') ?? '').trim()
    if (!name || !description) {
      setValidationError('Enter a project name and description.')
      return
    }

    setValidationError('')
    const projectTags = new Set(tags)
    if (tag.trim()) projectTags.add(tag.trim())
    create.mutate({
      name,
      description,
      project_type: type,
      tags: Array.from(projectTags, (text) => ({ text })),
      random_order: fields.has('randomOrder'),
      collaborative_annotation: fields.has('collaborativeAnnotation'),
      single_class_classification: classification && fields.has('singleLabel'),
      allow_member_to_create_label_type: supportsLabelTypes && fields.has('allowMemberLabels'),
      ...(sequence && {
        allow_overlapping: fields.has('allowOverlapping'),
        grapheme_mode: fields.has('graphemeMode'),
        use_relation: fields.has('useRelation'),
      }),
    })
  }

  return (
    <Card>
      <CardHeader>
        <h1 className="text-2xl font-semibold tracking-tight">
          {t('react.create-project', 'Create project')}
        </h1>
      </CardHeader>
      <CardContent>
        <form method="post" onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy} className="grid gap-6">
            <ProjectTypeField value={type} onChange={setType} />
            <div className="grid max-w-3xl gap-2">
              <Label htmlFor="new-project-name">{t('overview.projectName', 'Project name')}</Label>
              <Input id="new-project-name" name="name" required maxLength={100} />
            </div>
            <div className="grid max-w-3xl gap-2">
              <Label htmlFor="new-project-description">
                {t('generic.description', 'Description')}
              </Label>
              <textarea
                id="new-project-description"
                name="description"
                required
                rows={3}
                className="min-h-20 rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
            </div>
            <div className="grid max-w-3xl gap-2">
              <Label htmlFor="new-project-tag">{t('react.tags', 'Tags')}</Label>
              {tags.length > 0 && (
                <ul className="flex flex-wrap gap-2" role="list">
                  {tags.map((text) => (
                    <li
                      key={text}
                      className="flex min-w-0 items-center gap-1 rounded-full border pl-3 text-sm"
                    >
                      <span className="wrap-anywhere">{text}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        className="rounded-full"
                        aria-label={`Remove tag ${text}`}
                        onClick={() => setTags(tags.filter((item) => item !== text))}
                      >
                        ×
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="flex gap-2">
                <Input
                  id="new-project-tag"
                  value={tag}
                  onChange={(event) => setTag(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
                      event.preventDefault()
                      addTag()
                    }
                  }}
                />
                <Button type="button" variant="outline" onClick={addTag} disabled={!tag.trim()}>
                  {t('react.add-tag', 'Add tag')}
                </Button>
              </div>
            </div>
            <fieldset className="grid gap-3">
              <legend className="mb-3 text-sm font-semibold">
                {t('react.annotation-options', 'Annotation options')}
              </legend>
              {classification && (
                <ProjectOption
                  name="singleLabel"
                  label={t('overview.allowSingleLabel', 'Allow only one label per example')}
                />
              )}
              {supportsLabelTypes && (
                <ProjectOption
                  name="allowMemberLabels"
                  label={t(
                    'react.allow-project-members-to-create-label-types',
                    'Allow project members to create label types',
                  )}
                />
              )}
              {sequence && (
                <>
                  <ProjectOption
                    name="allowOverlapping"
                    label={t('react.allow-overlapping-spans', 'Allow overlapping spans')}
                  />
                  <details className="w-fit text-sm motion-reduce:hidden">
                    <summary className="cursor-pointer">
                      {t(
                        'react.see-an-example-of-overlapping-spans',
                        'See an example of overlapping spans',
                      )}
                    </summary>
                    <img
                      src={overlappingSpans}
                      alt={t(
                        'react.annotation-example-with-overlapping-text-spans',
                        'Annotation example with overlapping text spans',
                      )}
                      loading="lazy"
                      className="mt-2 max-h-48 rounded-md border object-contain"
                    />
                  </details>
                  <ProjectOption
                    name="useRelation"
                    label={t('react.use-relation-labeling', 'Use relation labeling')}
                  />
                  <ProjectOption
                    name="graphemeMode"
                    label={t(
                      'react.count-grapheme-clusters-as-one-character',
                      'Count grapheme clusters as one character',
                    )}
                  />
                </>
              )}
              <ProjectOption
                name="randomOrder"
                label={t('overview.randomizeDocOrder', 'Randomize document order')}
              />
              <ProjectOption
                name="collaborativeAnnotation"
                label={t('overview.shareAnnotations', 'Share annotations with other members')}
              />
            </fieldset>
            {(validationError || create.isError) && (
              <p role="alert" className="text-sm text-destructive">
                {validationError || create.error?.message}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit">
                {busy ? t('react.creating', 'Creating…') : t('generic.create', 'Create')}
              </Button>
              {!busy && (
                <Button variant="ghost" asChild>
                  <a href="/projects/">{t('generic.cancel', 'Cancel')}</a>
                </Button>
              )}
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  )
}
