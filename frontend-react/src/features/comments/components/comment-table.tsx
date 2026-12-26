import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { Comment } from '../types'
import type { CommentSortField } from '../types'

type CommentTableProps = {
  comments: Comment[]
  username: string
  selected: number[]
  busy: boolean
  onSelectionChange: (ids: number[]) => void
  ordering: string
  onSort: (field: CommentSortField) => void
}

export function CommentTable({
  comments,
  username,
  selected,
  busy,
  onSelectionChange,
  ordering,
  onSort,
}: CommentTableProps) {
  const { t, i18n } = useTranslation()
  const dateFormat = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
  const columns = [
    { label: t('react.created', 'Created'), field: 'created_at' },
    { label: t('comments.document', 'Document'), field: 'example' },
  ] as const
  const ownIds = comments.filter((comment) => comment.username === username).map(({ id }) => id)
  const allSelected = Boolean(ownIds.length) && ownIds.every((id) => selected.includes(id))

  return (
    <div className="overflow-x-auto">
      <table
        aria-label={t('react.project-comments', 'Project comments')}
        className="w-full text-left text-sm"
      >
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="w-12 px-4 py-3">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                aria-label={t(
                  'react.select-all-your-comments-on-this-page',
                  'Select all your comments on this page',
                )}
                checked={allSelected}
                disabled={busy || !ownIds.length}
                ref={(input) => {
                  if (input) input.indeterminate = !allSelected && selected.length > 0
                }}
                onChange={(event) => onSelectionChange(event.target.checked ? ownIds : [])}
              />
            </th>
            <th scope="col" className="px-4 py-3 font-semibold">
              {t('annotation.commentPopupTitle', 'Comment')}
            </th>
            <th scope="col" className="min-w-36 px-4 py-3 font-semibold whitespace-nowrap">
              {t('user.username', 'Username')}
            </th>
            {columns.map(({ label, field }) => {
              const direction =
                ordering === field
                  ? 'ascending'
                  : ordering === '-' + field
                    ? 'descending'
                    : undefined
              return (
                <th key={field} scope="col" aria-sort={direction} className="px-4 py-2">
                  <Button variant="ghost" size="sm" className="-ml-2" onClick={() => onSort(field)}>
                    {label}
                    <span aria-hidden="true">
                      {direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'}
                    </span>
                  </Button>
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {comments.map((comment) => (
            <tr key={comment.id} className="border-t align-top hover:bg-muted/40">
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  className="size-4 accent-primary"
                  aria-label={`Select comment ${comment.id}`}
                  disabled={busy || comment.username !== username}
                  checked={selected.includes(comment.id)}
                  onChange={(event) =>
                    onSelectionChange(
                      event.target.checked
                        ? [...selected, comment.id]
                        : selected.filter((id) => id !== comment.id),
                    )
                  }
                />
              </td>
              <th
                scope="row"
                className="w-full min-w-48 px-4 py-3 font-normal whitespace-pre-wrap wrap-anywhere"
              >
                {comment.text}
              </th>
              <td className="px-4 py-3 wrap-anywhere">{comment.username ?? 'Deleted user'}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <time dateTime={comment.created_at}>
                  {dateFormat.format(new Date(comment.created_at))}
                </time>
              </td>
              <td className="px-4 py-3">{comment.example}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
