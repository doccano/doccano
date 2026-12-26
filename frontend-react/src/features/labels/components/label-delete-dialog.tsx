import { Trash2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { DeleteItemsDialog } from '@/components/ui/delete-items-dialog'
import type { LabelKind } from '@/features/projects/types'
import { deleteProjectLabels, deleteProjectLabelsKey, projectLabelsKey } from '../api/labels-api'
import type { ProjectLabel } from '../types'

export function LabelDeleteDialog({
  projectId,
  kind,
  selected,
  busy,
  onDeleted,
  restoreFocus,
}: {
  projectId: number
  kind: LabelKind
  selected: ProjectLabel[]
  busy: boolean
  onDeleted: () => void
  restoreFocus: () => void
}) {
  const { t } = useTranslation()
  const [deleteOpen, setDeleteOpen] = useState(false)
  const queryClient = useQueryClient()
  const remove = useMutation({
    mutationKey: deleteProjectLabelsKey(projectId, kind),
    mutationFn: (ids: number[]) => deleteProjectLabels(projectId, kind, ids),
    onSuccess: () => {
      setDeleteOpen(false)
      onDeleted()
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: [...projectLabelsKey(projectId), kind] }),
        queryClient.invalidateQueries({ queryKey: ['dataset-labels', projectId] }),
        queryClient.invalidateQueries({ queryKey: ['dataset', projectId] }),
      ])
    },
  })

  return (
    <DeleteItemsDialog
      itemType="label"
      items={selected.map(({ id, text }) => ({ id, name: text }))}
      open={deleteOpen}
      onOpenChange={(open) => {
        if (remove.isPending) return
        if (open) remove.reset()
        setDeleteOpen(open)
      }}
      onCloseAutoFocus={(event) => {
        if (!selected.length) {
          event.preventDefault()
          restoreFocus()
        }
      }}
      isDeleting={remove.isPending}
      hasError={remove.isError}
      onConfirm={() => remove.mutate(selected.map(({ id }) => id))}
      trigger={
        <Button type="button" variant="ghost" disabled={busy || !selected.length}>
          <Trash2 aria-hidden="true" />
          {t('generic.delete', 'Delete')}
        </Button>
      }
    />
  )
}
