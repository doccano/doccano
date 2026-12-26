import { Pencil } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import type { Member } from '@/features/members/types'
import { mediaSource } from '@/utils/media-source'
import type {
  AssignmentChange,
  DatasetColumn,
  DatasetKind,
  DatasetRowData,
  Example,
} from '../types'

function Assignees({
  example,
  members,
  busy,
  change,
}: {
  example: Example
  members: Member[]
  busy: boolean
  change: (change: AssignmentChange) => void
}) {
  const { t } = useTranslation()
  const candidates = members.filter(
    ({ user }) => !example.assignments.some(({ assignee_id }) => assignee_id === user),
  )
  return (
    <div className="grid min-w-40 gap-2">
      {example.assignments.length > 0 ? (
        <ul className="grid gap-1" role="list">
          {example.assignments.map((assignment) => (
            <li key={assignment.id} className="flex items-center justify-between gap-1">
              <span className="wrap-anywhere">{assignment.assignee}</span>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                aria-label={`Unassign ${assignment.assignee} from example ${example.id}`}
                disabled={busy}
                onClick={() => change({ assignment: assignment.id })}
              >
                ×
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-muted-foreground">{t('react.unassigned', 'Unassigned')}</span>
      )}
      {candidates.length > 0 && (
        <select
          value=""
          className="max-w-48 rounded-md border border-input bg-card px-2 py-1"
          aria-label={`Assign example ${example.id}`}
          disabled={busy}
          onChange={(event) => {
            if (event.target.value)
              change({ example: example.id, assignee: Number(event.target.value) })
          }}
        >
          <option value="">{t('react.add-assignee', 'Add assignee')}</option>
          {candidates.map(({ id, user, username }) => (
            <option key={id} value={user}>
              {username}
            </option>
          ))}
        </select>
      )}
    </div>
  )
}

function AnnotationLink({ href, children }: { href?: string; children: ReactNode }) {
  return href ? (
    <a
      href={href}
      className="inline-block max-w-full rounded-sm text-primary underline decoration-primary/40 underline-offset-2 hover:decoration-primary focus-visible:outline-2 focus-visible:outline-ring"
    >
      {children}
    </a>
  ) : (
    children
  )
}

export function DatasetRow({
  row,
  kind,
  columns,
  showFilename,
  busy,
  management,
}: {
  row: DatasetRowData
  kind: DatasetKind
  columns: DatasetColumn[]
  showFilename: boolean
  busy: boolean
  management?: {
    members: Member[]
    selected: boolean
    onSelect: (selected: boolean) => void
    onAssignmentChange: (change: AssignmentChange) => void
  }
}) {
  const { t } = useTranslation()
  const { example, annotationHref, editHref } = row
  const editLabel = t('generic.edit', 'Edit')
  const source = kind !== 'text' ? mediaSource(example.filename) : undefined
  const filename = example.upload_name || `#${example.id}`

  return (
    <tr className="border-t align-top hover:bg-muted/40">
      {management && (
        <td className="px-4 py-3">
          <input
            type="checkbox"
            aria-label={`Select example ${example.id}`}
            className="size-4 accent-primary"
            checked={management.selected}
            disabled={busy}
            onChange={(event) => management.onSelect(event.target.checked)}
          />
        </td>
      )}
      {columns.map(({ id }) => {
        switch (id) {
          case 'status':
            return (
              <td key={id} className="px-4 py-3">
                <span
                  className={`rounded-full px-2 py-1 text-xs whitespace-nowrap ${
                    example.is_confirmed
                      ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
                      : 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200'
                  }`}
                >
                  {example.is_confirmed ? 'Finished' : 'In progress'}
                </span>
              </td>
            )
          case 'content':
            return (
              <td key={id} className="min-w-48 px-4 py-3">
                {kind === 'text' ? (
                  <div className="max-h-32 overflow-auto whitespace-pre-wrap wrap-anywhere">
                    <AnnotationLink href={annotationHref}>
                      {example.text || filename}
                    </AnnotationLink>
                  </div>
                ) : kind === 'image' ? (
                  <AnnotationLink href={annotationHref}>
                    {source ? (
                      <img
                        src={source}
                        alt={filename}
                        loading="lazy"
                        className="max-h-36 max-w-52 rounded object-contain hover:opacity-85"
                      />
                    ) : (
                      filename
                    )}
                  </AnnotationLink>
                ) : (
                  <>
                    {source ? (
                      <audio
                        src={source}
                        controls
                        preload="none"
                        aria-label={filename}
                        className="max-w-64"
                      />
                    ) : (
                      <span className="text-muted-foreground">
                        {t('react.preview-unavailable', 'Preview unavailable')}
                      </span>
                    )}
                    {!showFilename && (
                      <div className="mt-1 wrap-anywhere">
                        <AnnotationLink href={annotationHref}>{filename}</AnnotationLink>
                      </div>
                    )}
                  </>
                )}
              </td>
            )
          case 'filename':
            return (
              <td key={id} className="px-4 py-3 wrap-anywhere">
                {kind === 'audio' ? (
                  <AnnotationLink href={annotationHref}>{filename}</AnnotationLink>
                ) : (
                  example.upload_name || '—'
                )}
              </td>
            )
          case 'metadata':
            return (
              <td key={id} className="min-w-28 px-4 py-3">
                {example.meta && Object.keys(example.meta).length > 0 ? (
                  <pre className="max-h-32 overflow-auto text-xs whitespace-pre-wrap wrap-anywhere">
                    {JSON.stringify(example.meta, null, 2)}
                  </pre>
                ) : (
                  '—'
                )}
              </td>
            )
          case 'assignees':
            return (
              <td key={id} className="px-4 py-3">
                {management && (
                  <Assignees
                    example={example}
                    members={management.members}
                    busy={busy}
                    change={management.onAssignmentChange}
                  />
                )}
              </td>
            )
          case 'actions':
            return (
              <td key={id} className="px-4 py-2">
                {editHref && (
                  <Button asChild size="icon-sm" variant="ghost">
                    <a href={editHref} title={editLabel} aria-label={editLabel}>
                      <Pencil aria-hidden="true" />
                    </a>
                  </Button>
                )}
              </td>
            )
        }
      })}
    </tr>
  )
}
