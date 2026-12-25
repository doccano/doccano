import { Plus, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DeleteItemsDialog } from '@/components/ui/delete-items-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PaginationButtons } from '@/components/ui/pagination-buttons'
import {
  loadProjectMembers,
  projectMembersKey,
  removeProjectMembers,
  roleLabel,
} from '../api/members-api'
import type { Member } from '../types'
import { MemberForm } from './member-form'
import { MemberTable } from './member-table'
import type { MemberSort } from './member-table'

export function MemberList({ projectId, username }: { projectId: number; username: string }) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<MemberSort>({ field: 'username', descending: false })
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(10)
  const [selected, setSelected] = useState<number[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [editor, setEditor] = useState<{ member?: Member }>()
  const searchInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const queryKey = projectMembersKey(projectId)
  const query = useQuery({
    queryKey,
    queryFn: ({ signal }) => loadProjectMembers(projectId, signal),
  })
  const remove = useMutation({
    mutationFn: (ids: number[]) => removeProjectMembers(projectId, ids),
    onSuccess: () => {
      setSelected([])
      setDeleteOpen(false)
      return queryClient.invalidateQueries({ queryKey })
    },
  })
  const members = query.data ?? []
  const needle = search.trim().toLocaleLowerCase()
  const filtered = members.filter((member) =>
    [member.username, roleLabel(member.rolename)].some((value) =>
      value.toLocaleLowerCase().includes(needle),
    ),
  )
  filtered.sort((left, right) => {
    const compare =
      sort.field === 'rolename'
        ? roleLabel(left.rolename).localeCompare(roleLabel(right.rolename))
        : left.username.localeCompare(right.username)
    return (sort.descending ? -compare : compare) || left.id - right.id
  })
  const activePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / limit) - 1))
  const offset = activePage * limit
  const rows = filtered.slice(offset, offset + limit)
  const selectedMembers = members.filter(
    ({ id, username: name }) => selected.includes(id) && name !== username,
  )
  const busy = remove.isPending || query.isFetching

  return (
    <section className="min-w-0">
      <h1 className="sr-only">{t('members.members', 'Members')}</h1>
      <Card className="min-w-0 gap-0 overflow-hidden py-0">
        <div
          className="flex flex-wrap items-center gap-2 border-b p-4"
          role="group"
          aria-label={t('react.member-management', 'Member management')}
        >
          <Button disabled={busy || !query.isSuccess} onClick={() => setEditor({})}>
            <Plus aria-hidden="true" />
            {t('generic.add', 'Add')}
          </Button>
          <DeleteItemsDialog
            itemType="member"
            items={selectedMembers.map(({ id, username: name }) => ({ id, name }))}
            open={deleteOpen}
            onOpenChange={(open) => {
              if (remove.isPending) return
              if (open) remove.reset()
              setDeleteOpen(open)
            }}
            onCloseAutoFocus={(event) => {
              if (!selectedMembers.length) {
                event.preventDefault()
                searchInput.current?.focus()
              }
            }}
            isDeleting={remove.isPending}
            hasError={remove.isError}
            onConfirm={() => remove.mutate(selectedMembers.map(({ id }) => id))}
            trigger={
              <Button type="button" variant="ghost" disabled={busy || !selectedMembers.length}>
                <Trash2 aria-hidden="true" />
                {t('react.remove', 'Remove')}
              </Button>
            }
          />
        </div>
        <div role="search" aria-label={t('members.members', 'Members')} className="border-b p-4">
          <Label htmlFor="member-search" className="sr-only">
            {t('react.search-members', 'Search members')}
          </Label>
          <Input
            ref={searchInput}
            id="member-search"
            type="search"
            placeholder={t('react.filter-members', 'Filter members…')}
            className="w-56 max-w-full"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setSelected([])
              setPage(0)
            }}
          />
        </div>
        {query.isPending ? (
          <p role="status" className="p-4 text-sm text-muted-foreground">
            {t('react.loading-members', 'Loading members…')}
          </p>
        ) : query.isError ? (
          <div className="flex items-center gap-3 p-4">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-project-members', 'Could not load project members.')}
            </p>
            <Button variant="outline" onClick={() => void query.refetch()}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : (
          <>
            {rows.length > 0 ? (
              <MemberTable
                members={rows}
                username={username}
                selected={selected}
                busy={busy}
                onSelectionChange={setSelected}
                onEdit={(member) => setEditor({ member })}
                sort={sort}
                onSort={(field) => {
                  setSort({ field, descending: sort.field === field && !sort.descending })
                  setPage(0)
                }}
              />
            ) : (
              <p className="p-4 text-sm text-muted-foreground">
                {needle
                  ? t('react.no-members-match-your-search', 'No members match your search.')
                  : t('react.no-members-available', 'No members available.')}
              </p>
            )}
            <nav
              aria-label={t('react.member-pagination', 'Member pagination')}
              className="flex flex-wrap items-center justify-end gap-3 border-t px-4 py-3"
            >
              <Label htmlFor="member-page-size">{t('react.rows-per-page', 'Rows per page')}</Label>
              <select
                id="member-page-size"
                value={limit}
                className="h-9 rounded-md border border-input bg-card px-2 text-sm"
                onChange={(event) => {
                  setLimit(Number(event.target.value))
                  setPage(0)
                }}
              >
                {[10, 50, 100].map((size) => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <p className="text-sm text-muted-foreground">
                {rows.length
                  ? `${offset + 1}–${offset + rows.length} of ${filtered.length}`
                  : t('react.0-members', '0 members')}
              </p>
              <PaginationButtons
                count={filtered.length}
                limit={limit}
                offset={offset}
                changeOffset={(offset) => setPage(offset / limit)}
              />
            </nav>
          </>
        )}
      </Card>
      {editor && (
        <MemberForm
          projectId={projectId}
          members={members}
          member={editor.member}
          username={username}
          close={() => setEditor(undefined)}
          restoreFocus={() => searchInput.current?.focus()}
        />
      )}
    </section>
  )
}
