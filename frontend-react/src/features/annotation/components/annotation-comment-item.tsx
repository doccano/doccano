import { Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { Comment } from '@/features/comments/types'

export function AnnotationCommentItem({
  comment,
  formattedDate,
  actions,
  editor,
}: {
  comment: Comment
  formattedDate: string
  actions?: {
    disabled: boolean
    onEdit: () => void
    onDelete: (trigger: HTMLButtonElement) => void
  }
  editor?: ReactNode
}) {
  const { t } = useTranslation()
  const editLabel = t('generic.edit', 'Edit')
  const deleteLabel = t('generic.delete', 'Delete')

  return (
    <article className="py-2 text-sm">
      <div className="flex flex-wrap justify-between gap-2">
        <span className="font-medium wrap-anywhere">{comment.username ?? '—'}</span>
        <time dateTime={comment.created_at} className="text-xs text-muted-foreground">
          {formattedDate}
        </time>
        {actions && (
          <div className="flex gap-1">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={actions.disabled}
              title={editLabel}
              aria-label={editLabel}
              onClick={actions.onEdit}
            >
              <Pencil aria-hidden="true" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              disabled={actions.disabled}
              title={deleteLabel}
              aria-label={deleteLabel}
              onClick={(event) => actions.onDelete(event.currentTarget)}
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        )}
      </div>
      {editor ?? <p className="mt-2 whitespace-pre-wrap wrap-anywhere">{comment.text}</p>}
    </article>
  )
}

export function AnnotationCommentEditForm({
  value,
  busy,
  saving,
  error,
  onChange,
  onSave,
  onCancel,
}: {
  value: string
  busy: boolean
  saving: boolean
  error?: string
  onChange: (text: string) => void
  onSave: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()

  return (
    <form
      className="mt-2 grid gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (!busy && value.trim()) onSave()
      }}
    >
      <textarea
        aria-label={t('comments.message', 'Message')}
        rows={3}
        required
        value={value}
        disabled={busy}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-md border border-input bg-transparent p-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
      />
      {error !== undefined && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" disabled={busy} onClick={onCancel}>
          {t('generic.cancel', 'Cancel')}
        </Button>
        <Button type="submit" size="sm" disabled={busy || !value.trim()}>
          {saving ? t('react.saving', 'Saving…') : t('generic.save', 'Save')}
        </Button>
      </div>
    </form>
  )
}
