import { Pencil } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { roleLabel } from '../api/members-api'
import type { Member } from '../types'

export type SortField = 'username' | 'rolename'
export type MemberSort = { field: SortField; descending: boolean }

type MemberTableProps = {
  members: Member[]
  username: string
  selected: number[]
  busy: boolean
  onSelectionChange: (ids: number[]) => void
  onEdit: (member: Member) => void
  sort: MemberSort
  onSort: (field: SortField) => void
}

export function MemberTable({
  members,
  username,
  selected,
  busy,
  onSelectionChange,
  onEdit,
  sort,
  onSort,
}: MemberTableProps) {
  const { t } = useTranslation()
  const editLabel = t('generic.edit', 'Edit')
  const columns = [
    { key: 'username', label: t('generic.name', 'Name') },
    { key: 'rolename', label: t('members.role', 'Role') },
  ] as const
  const selectable = members.filter((member) => member.username !== username).map(({ id }) => id)
  const selectedHere = selectable.filter((id) => selected.includes(id))
  const allSelected = selectable.length > 0 && selectedHere.length === selectable.length

  return (
    <div className="overflow-x-auto">
      <table
        aria-label={t('react.project-members', 'Project members')}
        className="w-full text-left text-sm"
      >
        <thead className="bg-muted">
          <tr>
            <th scope="col" className="w-12 px-4 py-3">
              <input
                type="checkbox"
                className="size-4 accent-primary"
                aria-label={t(
                  'react.select-all-removable-members-on-this-page',
                  'Select all removable members on this page',
                )}
                checked={allSelected}
                disabled={busy || !selectable.length}
                ref={(input) => {
                  if (input) input.indeterminate = !allSelected && selectedHere.length > 0
                }}
                onChange={(event) =>
                  onSelectionChange(
                    event.target.checked
                      ? [...new Set([...selected, ...selectable])]
                      : selected.filter((id) => !selectable.includes(id)),
                  )
                }
              />
            </th>
            {columns.map(({ key, label }) => {
              const direction =
                sort.field === key ? (sort.descending ? 'descending' : 'ascending') : undefined
              return (
                <th key={key} scope="col" aria-sort={direction} className="px-4 py-2">
                  <Button variant="ghost" size="sm" className="-ml-2" onClick={() => onSort(key)}>
                    {label}
                    <span aria-hidden="true">
                      {direction === 'ascending' ? '↑' : direction === 'descending' ? '↓' : '↕'}
                    </span>
                  </Button>
                </th>
              )
            })}
            <th scope="col" className="px-4 py-3 font-semibold">
              {t('dataset.actions', 'Actions')}
            </th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => (
            <tr key={member.id} className="border-t hover:bg-muted/40">
              <td className="px-4 py-3">
                <input
                  type="checkbox"
                  aria-label={`Select ${member.username}`}
                  className="size-4 accent-primary"
                  disabled={busy || member.username === username}
                  checked={selected.includes(member.id)}
                  onChange={(event) =>
                    onSelectionChange(
                      event.target.checked
                        ? [...selected, member.id]
                        : selected.filter((id) => id !== member.id),
                    )
                  }
                />
              </td>
              <th scope="row" className="px-4 py-3 font-medium wrap-anywhere">
                {member.username}
              </th>
              <td className="px-4 py-3">{roleLabel(member.rolename)}</td>
              <td className="px-4 py-3">
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  disabled={busy}
                  onClick={() => onEdit(member)}
                  title={editLabel}
                  aria-label={`${editLabel}: ${member.username}`}
                >
                  <Pencil aria-hidden="true" />
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
