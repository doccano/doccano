import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import type { SubmitEvent } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { projectLabelsKey, saveProjectLabel } from '../api/labels-api'
import type { ProjectLabel } from '../types'
import type { LabelKind } from '@/features/projects/types'
import { labelPageUrl, labelShortcut } from '../utils'

const colorPattern = /^#[0-9a-f]{6}$/i
const colors = [
  '#73D8FF',
  '#009CE0',
  '#0062B1',
  '#AEA1FF',
  '#7B64FF',
  '#653294',
  '#FDA1FF',
  '#FA28FF',
  '#AB149E',
  '#68CCCA',
  '#16A5A5',
  '#0C797D',
  '#A4DD00',
  '#68BC00',
  '#194D33',
  '#FCDC00',
  '#FCC400',
  '#FB9E00',
  '#F44E3B',
  '#D33115',
  '#9F0500',
]
const defaultDraft = { text: '', prefix_key: null, suffix_key: null, background_color: colors[0] }
const keys = '0123456789abcdefghijklmnopqrstuvwxyz'.split('')
const selectClass = 'h-9 w-full rounded-md border border-input bg-card px-2 text-sm'

function contrastingText(hex: string) {
  const [red, green, blue] = [1, 3, 5].map((index) => {
    const channel = Number.parseInt(hex.slice(index, index + 2), 16) / 255
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
  })
  return red * 0.2126 + green * 0.7152 + blue * 0.0722 > 0.179 ? '#000000' : '#ffffff'
}

type LabelDraft = Omit<ProjectLabel, 'id' | 'text_color'>

export function LabelForm({
  projectId,
  kind,
  label,
  labels,
}: {
  projectId: number
  kind: LabelKind
  label?: ProjectLabel
  labels: ProjectLabel[]
}) {
  const { t } = useTranslation()
  const [draft, setDraft] = useState<LabelDraft>(label ?? defaultDraft)
  const [validationError, setValidationError] = useState('')
  const [savedName, setSavedName] = useState('')
  const nameInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const listUrl = labelPageUrl(projectId, kind)
  const labelKey = [...projectLabelsKey(projectId), kind]
  const save = useMutation({
    mutationFn: ({ fields }: { fields: Omit<ProjectLabel, 'id'>; addAnother: boolean }) =>
      saveProjectLabel(projectId, kind, fields, label?.id),
    onSuccess: (saved, { addAnother }) => {
      queryClient.setQueryData<ProjectLabel[]>(labelKey, (current = []) =>
        label ? current.map((item) => (item.id === saved.id ? saved : item)) : [...current, saved],
      )
      if (!addAnother) {
        window.location.assign(listUrl)
        return
      }
      setDraft(defaultDraft)
      setSavedName(saved.text)
    },
  })

  const busy = save.isPending || (save.isSuccess && !save.variables.addAnother)
  const validColor = colorPattern.test(draft.background_color)
  const background = validColor ? draft.background_color : defaultDraft.background_color
  const textColor = contrastingText(background)
  const otherLabels = labels.filter(({ id }) => id !== label?.id)
  const shortcut = labelShortcut(draft)

  useEffect(() => {
    if (savedName && !busy) nameInput.current?.focus()
  }, [busy, savedName])

  function change(values: Partial<LabelDraft>) {
    setDraft((current) => ({ ...current, ...values }))
    setValidationError('')
    setSavedName('')
    if (save.isError) save.reset()
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    const text = draft.text.trim()
    const prefix = draft.suffix_key ? draft.prefix_key : null
    if (!text || !validColor) {
      setValidationError('Enter a label name and a valid hex color.')
      return
    }
    if (otherLabels.some((item) => item.text === text)) {
      setValidationError('A label with this name already exists.')
      return
    }
    if (
      draft.suffix_key &&
      otherLabels.some((item) => item.suffix_key === draft.suffix_key && item.prefix_key === prefix)
    ) {
      setValidationError('A label already uses this shortcut.')
      return
    }

    const submitter = event.nativeEvent.submitter as HTMLButtonElement | null
    setSavedName('')
    save.mutate({
      fields: {
        text,
        prefix_key: prefix,
        suffix_key: draft.suffix_key,
        background_color: background,
        text_color: textColor,
      },
      addAnother: !label && submitter?.value === 'another',
    })
  }

  return (
    <Card>
      <CardHeader>
        <h1 className="text-xl font-semibold">
          {label ? t('react.edit-label', 'Edit label') : t('labels.createLabel', 'Create label')}
        </h1>
        <p className="text-sm text-muted-foreground capitalize">
          {kind} {t('labels.labelName', 'label')}
        </p>
      </CardHeader>
      <CardContent>
        <form method="post" onSubmit={submit} aria-busy={busy}>
          <fieldset disabled={busy} className="grid max-w-xl gap-5">
            <div className="grid gap-2">
              <Label htmlFor="label-name">{t('labels.labelName', 'Label name')}</Label>
              <Input
                ref={nameInput}
                id="label-name"
                name="text"
                value={draft.text}
                maxLength={100}
                required
                onChange={(event) => change({ text: event.target.value })}
              />
            </div>
            <fieldset className="grid gap-2">
              <legend className="mb-2 text-sm font-medium">
                {t('react.shortcut', 'Shortcut')}
              </legend>
              <div className="grid grid-cols-2 gap-3">
                <Label htmlFor="label-prefix" className="sr-only">
                  {t('react.modifier-keys', 'Modifier keys')}
                </Label>
                <select
                  id="label-prefix"
                  className={selectClass}
                  value={draft.prefix_key ?? ''}
                  onChange={(event) => change({ prefix_key: event.target.value || null })}
                >
                  <option value="">{t('react.no-modifier', 'No modifier')}</option>
                  <option value="ctrl">{t('react.ctrl', 'Ctrl')}</option>
                  <option value="shift">{t('react.shift', 'Shift')}</option>
                  <option value="ctrl shift">{t('react.ctrl-shift', 'Ctrl + Shift')}</option>
                </select>
                <Label htmlFor="label-suffix" className="sr-only">
                  {t('react.shortcut-key', 'Shortcut key')}
                </Label>
                <select
                  id="label-suffix"
                  className={selectClass}
                  value={draft.suffix_key ?? ''}
                  onChange={(event) =>
                    change({
                      suffix_key: event.target.value || null,
                      ...(event.target.value ? {} : { prefix_key: null }),
                    })
                  }
                >
                  <option value="">{t('react.no-shortcut', 'No shortcut')}</option>
                  {keys.map((key) => (
                    <option
                      key={key}
                      value={key}
                      disabled={otherLabels.some(
                        (item) => item.suffix_key === key && item.prefix_key === draft.prefix_key,
                      )}
                    >
                      {key}
                    </option>
                  ))}
                </select>
              </div>
            </fieldset>
            <div className="grid gap-2">
              <Label htmlFor="label-color">{t('labels.color', 'Color')}</Label>
              <div className="flex items-center gap-2">
                <Input
                  id="label-color"
                  className="w-32"
                  required
                  pattern="#[0-9a-fA-F]{6}"
                  value={draft.background_color}
                  onChange={(event) => change({ background_color: event.target.value })}
                />
                <input
                  type="color"
                  aria-label={t('react.choose-a-color', 'Choose a color')}
                  value={background}
                  className="h-9 w-12 rounded-md border border-input bg-card p-1"
                  onChange={(event) =>
                    change({ background_color: event.target.value.toUpperCase() })
                  }
                />
              </div>
              <div
                className="flex flex-wrap gap-1.5"
                role="group"
                aria-label={t('react.suggested-colors', 'Suggested colors')}
              >
                {colors.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`Use color ${color}`}
                    aria-pressed={color.toLowerCase() === background.toLowerCase()}
                    className="size-7 rounded border aria-pressed:ring-2 aria-pressed:ring-ring aria-pressed:ring-offset-2 aria-pressed:ring-offset-card"
                    style={{ backgroundColor: color }}
                    onClick={() => change({ background_color: color })}
                  />
                ))}
              </div>
            </div>
            <div className="grid justify-items-start gap-2">
              <p className="text-sm font-medium">{t('react.preview', 'Preview')}</p>
              <span
                className="max-w-full rounded-full px-3 py-1 text-sm wrap-anywhere"
                style={{ backgroundColor: background, color: textColor }}
              >
                {draft.text.trim() || t('labels.labelName', 'Label')}
                {shortcut && <span className="ml-2 font-mono text-xs">{shortcut}</span>}
              </span>
            </div>
            {(validationError || save.isError) && (
              <p role="alert" className="text-sm text-destructive">
                {validationError || save.error?.message}
              </p>
            )}
            {savedName && (
              <p role="status" className="text-sm">
                {t('react.saved', 'Saved “')}
                {savedName}”.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <Button type="submit">
                {busy ? t('react.saving', 'Saving…') : t('generic.save', 'Save')}
              </Button>
              {!label && (
                <Button type="submit" variant="ghost" value="another">
                  {t('react.save-and-add-another', 'Save and add another')}
                </Button>
              )}
              {!busy && (
                <Button asChild variant="ghost">
                  <a href={listUrl}>{t('generic.cancel', 'Cancel')}</a>
                </Button>
              )}
            </div>
          </fieldset>
        </form>
      </CardContent>
    </Card>
  )
}
