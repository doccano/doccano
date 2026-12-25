import { useInfiniteQuery, useIsMutating, useMutation, useQueryClient } from '@tanstack/react-query'
import { useId, useRef, useState, type SubmitEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { DeleteItemsDialog } from '@/components/ui/delete-items-dialog'
import { Label } from '@/components/ui/label'
import {
  commentsKey,
  createComment,
  deleteComments,
  loadComments,
  updateComment,
} from '@/features/comments/api/comments-api'
import type { Comment } from '@/features/comments/types'
import { AnnotationCommentEditForm, AnnotationCommentItem } from './annotation-comment-item'

export function AnnotationComments({
  projectId,
  exampleId,
  username,
  enabled,
  draft,
  onDraftChange,
}: {
  projectId: number
  exampleId: number
  username: string
  enabled: boolean
  draft: string
  onDraftChange: (value: string, previous?: string) => void
}) {
  const { t, i18n } = useTranslation()
  const client = useQueryClient()
  const draftId = useId()
  const [editing, setEditing] = useState<{ id: number; text: string }>()
  const [deleting, setDeleting] = useState<Comment>()
  const deleteTrigger = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const key = ['annotation-comments', projectId, exampleId]
  const comments = useInfiniteQuery({
    queryKey: key,
    enabled,
    initialPageParam: 0,
    queryFn: ({ signal, pageParam }) =>
      loadComments(
        projectId,
        new URLSearchParams({
          example: String(exampleId),
          ordering: '-created_at,-id',
          offset: String(pageParam),
          limit: '10',
        }),
        signal,
      ),
    getNextPageParam: (last, pages) =>
      last.next ? pages.reduce((total, page) => total + page.results.length, 0) : undefined,
  })
  const mutationKey = [...key, 'post']
  const isPosting = useIsMutating({ mutationKey }) > 0
  const refreshComments = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: key }),
      client.invalidateQueries({ queryKey: commentsKey(projectId) }),
    ])
  const post = useMutation({
    mutationKey,
    mutationFn: (value: string) => createComment(projectId, exampleId, value.trim()),
    onSuccess: (_, submittedDraft) => {
      onDraftChange('', submittedDraft)
      return refreshComments()
    },
  })
  const edit = useMutation({
    mutationFn: ({ id, text }: { id: number; text: string }) =>
      updateComment(projectId, id, text.trim()),
    onSuccess: async () => {
      await refreshComments()
      setEditing(undefined)
    },
  })
  const remove = useMutation({
    mutationFn: (id: number) => deleteComments(projectId, [id]),
    onSuccess: async () => {
      await refreshComments()
      setDeleting(undefined)
    },
  })
  const actionPending = edit.isPending || remove.isPending
  const title = t('comments.comments', 'Comments')
  const dateFormat = new Intl.DateTimeFormat(i18n.resolvedLanguage, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  function startEditing(comment: Comment) {
    edit.reset()
    setEditing({ id: comment.id, text: comment.text })
  }

  function startDeleting(comment: Comment, trigger: HTMLButtonElement) {
    deleteTrigger.current = trigger
    remove.reset()
    setDeleting(comment)
  }

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (draft.trim() && !isPosting) post.mutate(draft)
  }

  return (
    <div className="flex min-h-0 min-w-0 flex-col">
      <h2
        ref={heading}
        tabIndex={-1}
        className="flex shrink-0 items-center gap-2 px-4 py-3 font-semibold"
      >
        {title}
        {comments.data && (
          <span className="font-normal tabular-nums text-muted-foreground">
            {comments.data.pages[0].count}
          </span>
        )}
      </h2>
      <div className="grid min-h-0 max-h-[35dvh] content-start gap-3 overflow-y-auto overscroll-contain px-4 pb-3 lg:max-h-none">
        {comments.isPending && (
          <p role="status" className="text-sm text-muted-foreground">
            {t('react.loading-comments', 'Loading comments…')}
          </p>
        )}
        {comments.isError && (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert" className="text-sm text-destructive">
              {comments.error.message}
            </p>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void comments.refetch()}
            >
              {t('react.retry', 'Retry')}
            </Button>
          </div>
        )}
        {comments.data?.pages[0].count === 0 && (
          <p className="text-sm text-muted-foreground">
            {t('react.no-comments-available', 'No comments available.')}
          </p>
        )}
        {comments.data?.pages
          .flatMap(({ results }) => results)
          .map((comment) => (
            <AnnotationCommentItem
              key={comment.id}
              comment={comment}
              formattedDate={dateFormat.format(new Date(comment.created_at))}
              actions={
                comment.username === username
                  ? {
                      disabled: actionPending,
                      onEdit: () => startEditing(comment),
                      onDelete: (trigger) => startDeleting(comment, trigger),
                    }
                  : undefined
              }
              editor={
                editing?.id === comment.id ? (
                  <AnnotationCommentEditForm
                    value={editing.text}
                    busy={actionPending}
                    saving={edit.isPending}
                    error={edit.isError ? edit.error.message : undefined}
                    onChange={(value) => setEditing({ id: comment.id, text: value })}
                    onSave={() => edit.mutate(editing)}
                    onCancel={() => setEditing(undefined)}
                  />
                ) : undefined
              }
            />
          ))}
        {comments.hasNextPage && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="justify-self-start"
            disabled={comments.isFetching}
            onClick={() => void comments.fetchNextPage()}
          >
            {t('react.load-older-comments', 'Load older comments')}
          </Button>
        )}
      </div>
      <form onSubmit={submit} className="grid shrink-0 gap-2 border-t p-4">
        <Label htmlFor={draftId} className="sr-only">
          {t('comments.message', 'Message')}
        </Label>
        <textarea
          id={draftId}
          rows={3}
          value={draft}
          disabled={isPosting}
          onChange={(event) => onDraftChange(event.target.value)}
          className="min-h-15 rounded-md border border-input bg-transparent p-2 text-sm focus-visible:outline-2 focus-visible:outline-ring"
        />
        {post.isError && (
          <p role="alert" className="text-sm text-destructive">
            {post.error.message}
          </p>
        )}
        <Button type="submit" disabled={isPosting || !draft.trim()} className="justify-self-end">
          {isPosting ? t('react.sending-comment', 'Sending…') : t('comments.send', 'Send')}
        </Button>
      </form>
      <DeleteItemsDialog
        itemType="comment"
        items={deleting ? [{ id: deleting.id, name: deleting.text }] : []}
        open={deleting !== undefined}
        onOpenChange={(open) => {
          if (!open && !remove.isPending) setDeleting(undefined)
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          if (deleteTrigger.current?.isConnected) deleteTrigger.current.focus()
          else heading.current?.focus()
        }}
        onConfirm={() => {
          if (deleting && !remove.isPending) remove.mutate(deleting.id)
        }}
        isDeleting={remove.isPending}
        hasError={remove.isError}
      />
    </div>
  )
}
