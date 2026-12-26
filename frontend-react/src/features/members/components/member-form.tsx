import { useTranslation } from 'react-i18next'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from '@/components/ui/dialog'
import { useEffect, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  addProjectMember,
  loadRoles,
  projectMembersKey,
  roleLabel,
  searchUsers,
  updateProjectMemberRole,
} from '../api/members-api'
import type { Member } from '../types'

type MemberFormProps = {
  projectId: number
  members: Member[]
  member?: Member
  username: string
  close: () => void
  restoreFocus: () => void
}

const selectClass = 'h-9 w-full rounded-md border border-input bg-card px-2 text-sm'

export function MemberForm({
  projectId,
  members,
  member,
  username,
  close,
  restoreFocus,
}: MemberFormProps) {
  const { t } = useTranslation()
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const [user, setUser] = useState('')
  const [role, setRole] = useState(member ? String(member.role) : '')
  const queryClient = useQueryClient()
  const roles = useQuery({ queryKey: ['roles'], queryFn: ({ signal }) => loadRoles(signal) })
  const users = useQuery({
    queryKey: ['member-user-search', projectId, term],
    queryFn: ({ signal }) => searchUsers(projectId, term, signal),
    enabled: !member && Boolean(term),
  })
  const selectedRole =
    role || String(roles.data?.find(({ name }) => name === 'annotator')?.id ?? '')
  const searchPending = term !== search.trim()
  const candidates = (users.data ?? []).filter(({ id }) => !members.some(({ user }) => user === id))
  const save = useMutation({
    mutationFn: () =>
      member
        ? updateProjectMemberRole(projectId, member.id, Number(selectedRole))
        : addProjectMember(projectId, Number(user), Number(selectedRole)),
    onSuccess: async () => {
      if (member?.username === username && selectedRole !== String(member.role)) {
        window.location.assign(`/projects/${projectId}/`)
        return
      }

      await queryClient.invalidateQueries({ queryKey: projectMembersKey(projectId) })
      close()
    },
  })

  useEffect(() => {
    if (member || !searchPending) return
    const timer = window.setTimeout(() => setTerm(search.trim()), 250)
    return () => window.clearTimeout(timer)
  }, [member, search, searchPending])

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !save.isPending) close()
      }}
    >
      <DialogContent
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          restoreFocus()
        }}
        className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg"
      >
        <form
          className="grid gap-4"
          method="post"
          onSubmit={(event) => {
            event.preventDefault()
            if (selectedRole && (member || user) && !save.isPending) save.mutate()
          }}
        >
          <div className="grid gap-2">
            <DialogTitle>
              {member
                ? t('react.edit-member', 'Edit member')
                : t('members.addMember', 'Add member')}
            </DialogTitle>
            <DialogDescription>
              {member
                ? t('react.change-project-role-for-user', {
                    defaultValue: 'Change the project role for {username}.',
                    username: member.username,
                  })
                : t(
                    'react.find-an-existing-user-and-assign-a-project-role',
                    'Find an existing user and assign a project role.',
                  )}
            </DialogDescription>
          </div>
          <fieldset className="grid gap-4" disabled={save.isPending}>
            {!member && (
              <div className="grid gap-2">
                <Label htmlFor="member-user-search">
                  {t('react.search-users', 'Search users')}
                </Label>
                <Input
                  id="member-user-search"
                  type="search"
                  value={search}
                  placeholder={t('user.username', 'Username')}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    setUser('')
                  }}
                />
                {search.trim() && (
                  <>
                    <Label htmlFor="member-user" className="sr-only">
                      {t('react.user', 'User')}
                    </Label>
                    <select
                      id="member-user"
                      value={user}
                      className={selectClass}
                      required
                      disabled={searchPending || users.isFetching}
                      onChange={(event) => setUser(event.target.value)}
                    >
                      <option value="">
                        {searchPending || users.isFetching
                          ? t('react.searching', 'Searching…')
                          : users.isError
                            ? t('react.could-not-find-users', 'Could not find users')
                            : candidates.length
                              ? t('react.select-a-user', 'Select a user')
                              : t('react.no-available-users', 'No available users')}
                      </option>
                      {candidates.map(({ id, username: name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </select>
                    {users.isError && (
                      <Button
                        type="button"
                        variant="ghost"
                        className="w-fit"
                        onClick={() => void users.refetch()}
                      >
                        {t('react.retry-user-search', 'Retry user search')}
                      </Button>
                    )}
                  </>
                )}
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="member-role">{t('members.role', 'Role')}</Label>
              <select
                id="member-role"
                value={selectedRole}
                className={selectClass}
                required
                onChange={(event) => setRole(event.target.value)}
              >
                <option value="">
                  {roles.isPending
                    ? t('react.loading-roles', 'Loading roles…')
                    : t('react.select-a-role', 'Select a role')}
                </option>
                {roles.data?.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {roleLabel(name)}
                  </option>
                ))}
              </select>
              {roles.isError && (
                <div className="flex flex-wrap items-center gap-2">
                  <p role="alert" className="text-sm text-destructive">
                    {t('react.could-not-load-roles', 'Could not load roles.')}
                  </p>
                  <Button type="button" variant="ghost" onClick={() => void roles.refetch()}>
                    {t('react.retry', 'Retry')}
                  </Button>
                </div>
              )}
            </div>
          </fieldset>
          {save.isError && (
            <p role="alert" className="text-sm text-destructive">
              {save.error.message}
            </p>
          )}
          <div className="flex justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="ghost" disabled={save.isPending}>
                {t('generic.cancel', 'Cancel')}
              </Button>
            </DialogClose>
            <Button
              type="submit"
              disabled={save.isPending || !roles.isSuccess || !selectedRole || (!member && !user)}
            >
              {save.isPending ? t('react.saving', 'Saving…') : t('generic.save', 'Save')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
