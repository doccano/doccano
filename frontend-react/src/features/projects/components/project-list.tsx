import { Copy, Plus, Search, Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { projectsQueryKey, cloneProject, deleteProjects } from '../api/projects-api'
import { DeleteItemsDialog } from '@/components/ui/delete-items-dialog'
import { ProjectPagination } from './project-pagination'
import { ProjectTable } from './project-table'
import { useProjectList } from '../hooks/use-project-list'

export function ProjectList({ canManage }: { canManage: boolean }) {
  const { t } = useTranslation()
  const { query, search, setSearch, projects, isLoading } = useProjectList()
  const [selected, setSelected] = useState<number[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const clone = useMutation({
    mutationFn: cloneProject,
    onSuccess: (project) => window.location.assign(`/projects/${project.id}/`),
  })
  const remove = useMutation({
    mutationFn: deleteProjects,
    onSuccess: () => {
      setDeleteOpen(false)
      setSelected([])
      return queryClient.invalidateQueries({ queryKey: projectsQueryKey })
    },
  })

  const isMutating = clone.isPending || clone.isSuccess || remove.isPending
  const actionsDisabled = isMutating || isLoading || !projects.isSuccess
  const selectedProjects = projects.data?.results.filter(({ id }) => selected.includes(id)) ?? []

  function changeSearch(value: string) {
    setSearch(value)
    if (value.trim() !== query.q) {
      setSelected([])
      if (clone.isError) clone.reset()
    }
  }

  function cloneSelected() {
    clone.mutate(selected[0])
  }

  function changeDeleteOpen(open: boolean) {
    if (remove.isPending) return

    if (open) {
      remove.reset()
      clone.reset()
    }
    setDeleteOpen(open)
  }

  return (
    <Card className="gap-0 overflow-hidden py-0">
      {canManage && (
        <div className="flex flex-wrap items-center gap-2 border-b p-4">
          <Button asChild>
            <a href="/projects/create/">
              <Plus aria-hidden="true" />
              {t('generic.create', 'Create')}
            </a>
          </Button>
          <Button
            variant="ghost"
            disabled={actionsDisabled || selected.length !== 1}
            onClick={cloneSelected}
          >
            <Copy aria-hidden="true" />
            {t('react.clone', 'Clone')}
          </Button>
          <DeleteItemsDialog
            trigger={
              <Button variant="ghost" disabled={actionsDisabled || selectedProjects.length === 0}>
                <Trash2 aria-hidden="true" />
                {t('generic.delete', 'Delete')}
              </Button>
            }
            items={selectedProjects}
            itemType="project"
            open={deleteOpen}
            onOpenChange={changeDeleteOpen}
            onCloseAutoFocus={(event) => {
              if (selected.length === 0) {
                event.preventDefault()
                searchInput.current?.focus()
              }
            }}
            onConfirm={() => remove.mutate(selectedProjects.map(({ id }) => id))}
            isDeleting={remove.isPending}
            hasError={remove.isError}
          />
        </div>
      )}
      <div
        className="relative border-b bg-muted/50"
        role="search"
        aria-label={t('header.projects', 'Projects')}
      >
        <Label htmlFor="project-search" className="sr-only">
          {t('react.search-projects', 'Search projects')}
        </Label>
        <Search
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 left-4 my-auto size-5 text-muted-foreground"
        />
        <Input
          ref={searchInput}
          id="project-search"
          type="search"
          value={search}
          onChange={(event) => changeSearch(event.target.value)}
          placeholder={t('generic.search', 'Search')}
          className="h-14 rounded-none border-0 bg-transparent pl-12 shadow-none focus-visible:ring-inset"
        />
      </div>

      {clone.isError && (
        <p role="alert" className="border-b px-4 py-3 text-sm text-destructive">
          {t('react.could-not-clone-the-selected-project', 'Could not clone the selected project.')}
        </p>
      )}

      {projects.isError ? (
        <div className="flex flex-wrap items-center gap-3 p-6">
          <p role="alert" className="text-sm text-destructive">
            {t('react.could-not-load-projects', 'Could not load projects.')}
          </p>
          <Button variant="outline" onClick={() => void projects.refetch()}>
            {t('react.retry', 'Retry')}
          </Button>
        </div>
      ) : isLoading || !projects.isSuccess ? (
        <p role="status" className="p-6 text-sm text-muted-foreground">
          {t('react.loading-projects', 'Loading projects…')}
        </p>
      ) : (
        <>
          {projects.data.results.length > 0 ? (
            <ProjectTable
              projects={projects.data.results}
              query={query}
              canSelect={canManage}
              selectionDisabled={isMutating}
              selected={selected}
              onSelectionChange={setSelected}
            />
          ) : (
            <p className="p-6 text-sm text-muted-foreground">
              {query.q
                ? t('react.no-projects-match-your-search', 'No projects match your search.')
                : t('react.no-projects-available', 'No projects available.')}
            </p>
          )}
          <ProjectPagination projects={projects.data} query={query} />
        </>
      )}
    </Card>
  )
}
