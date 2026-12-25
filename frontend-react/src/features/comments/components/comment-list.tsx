import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { DeleteItemsDialog } from '@/components/ui/delete-items-dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { ServerPagination } from '@/components/ui/server-pagination'
import { commentsKey, deleteComments } from '../api/comments-api'
import { CommentTable } from './comment-table'
import { useComments } from '../hooks/use-comments'

export function CommentList({ projectId, username }: { projectId: number; username: string }) {
  const { t } = useTranslation()
  const { query, search, setSearch, comments, busy, changeQuery } = useComments(projectId)
  const [selected, setSelected] = useState<number[]>([])
  const [deleteOpen, setDeleteOpen] = useState(false)
  const searchInput = useRef<HTMLInputElement>(null)
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationFn: (ids: number[]) => deleteComments(projectId, ids),
    onSuccess: () => {
      setDeleteOpen(false)
      setSelected([])
      return queryClient.invalidateQueries({ queryKey: commentsKey(projectId) })
    },
  })
  const data = comments.data
  const selectedComments =
    data?.results.filter(
      ({ id, username: author }) => author === username && selected.includes(id),
    ) ?? []
  const actionsDisabled = busy || remove.isPending

  return (
    <section className="min-w-0">
      <h1 className="sr-only">{t('comments.comments', 'Comments')}</h1>
      <Card className="min-w-0 gap-0 overflow-hidden py-0">
        <div className="flex flex-wrap items-center gap-3 border-b p-4">
          <DeleteItemsDialog
            itemType="comment"
            items={selectedComments.map(({ id, text }) => ({ id, name: text }))}
            open={deleteOpen}
            onOpenChange={(open) => {
              if (remove.isPending) return
              if (open) remove.reset()
              setDeleteOpen(open)
            }}
            onCloseAutoFocus={(event) => {
              if (!selectedComments.length) {
                event.preventDefault()
                searchInput.current?.focus()
              }
            }}
            isDeleting={remove.isPending}
            hasError={remove.isError}
            onConfirm={() => remove.mutate(selectedComments.map(({ id }) => id))}
            trigger={
              <Button
                type="button"
                variant="ghost"
                disabled={actionsDisabled || !selectedComments.length}
              >
                <Trash2 aria-hidden="true" />
                {t('generic.delete', 'Delete')}
              </Button>
            }
          />
        </div>
        <div role="search" aria-label={t('comments.comments', 'Comments')} className="border-b p-4">
          <Label htmlFor="comment-search" className="sr-only">
            {t('react.search-comments', 'Search comments')}
          </Label>
          <Input
            ref={searchInput}
            id="comment-search"
            type="search"
            placeholder={t('react.filter-comments', 'Filter comments…')}
            className="w-56 max-w-full"
            value={search}
            onChange={(event) => {
              setSelected([])
              setSearch(event.target.value)
            }}
          />
        </div>
        {busy || comments.isPending ? (
          <p role="status" className="p-4 text-sm text-muted-foreground">
            {t('react.loading-comments', 'Loading comments…')}
          </p>
        ) : comments.isError ? (
          <div className="flex items-center gap-3 p-4">
            <p role="alert" className="text-sm text-destructive">
              {t('react.could-not-load-comments', 'Could not load comments.')}
            </p>
            <Button variant="outline" onClick={() => void comments.refetch()}>
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        ) : (
          data && (
            <>
              {data.results.length > 0 ? (
                <CommentTable
                  comments={data.results}
                  username={username}
                  selected={selected}
                  busy={actionsDisabled}
                  onSelectionChange={setSelected}
                  ordering={query.ordering}
                  onSort={(field) => {
                    setSelected([])
                    changeQuery({ ordering: query.ordering === field ? '-' + field : field })
                  }}
                />
              ) : (
                <p className="p-4 text-sm text-muted-foreground">
                  {query.q
                    ? t('react.no-comments-match-your-search', 'No comments match your search.')
                    : t('react.no-comments-available', 'No comments available.')}
                </p>
              )}
              <ServerPagination
                label={t('comments.comments', 'Comments')}
                emptyText={t('react.0-comments', '0 comments')}
                page={data}
                limit={query.limit}
                offset={query.offset}
                disabled={actionsDisabled}
                changePage={(params) => {
                  setSelected([])
                  changeQuery(params)
                }}
              />
            </>
          )
        )}
      </Card>
    </section>
  )
}
