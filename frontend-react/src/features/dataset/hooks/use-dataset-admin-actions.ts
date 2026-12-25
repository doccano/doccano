import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { loadProjectMembers, projectMembersKey } from '@/features/members/api/members-api'
import {
  assignExample,
  bulkAssignExamples,
  datasetQueryKey,
  deleteAllExamples,
  deleteExamples,
  resetAssignments,
  unassignExample,
} from '../api/dataset-api'
import type {
  AssignmentChange,
  AssignmentStrategy,
  AssignmentWorkload,
  DatasetDialogKind,
} from '../types'

type DatasetAction =
  | { kind: 'deleteSelected'; ids: number[] }
  | { kind: 'deleteAll' | 'reset' }
  | { kind: 'assign'; strategy: AssignmentStrategy; workloads: AssignmentWorkload[] }
  | { kind: 'changeAssignment'; change: AssignmentChange }

export function useDatasetAdminActions(
  projectId: number,
  isProjectAdmin: boolean,
  onDeleteSuccess: () => void,
) {
  const [dialog, setDialog] = useState<DatasetDialogKind>()
  const queryClient = useQueryClient()
  const membership = useQuery({
    queryKey: projectMembersKey(projectId),
    queryFn: ({ signal }) => loadProjectMembers(projectId, signal),
    enabled: isProjectAdmin,
  })

  const update = useMutation({
    mutationFn: (action: DatasetAction) => {
      switch (action.kind) {
        case 'deleteSelected':
          return deleteExamples(projectId, action.ids)
        case 'deleteAll':
          return deleteAllExamples(projectId)
        case 'assign':
          return bulkAssignExamples(projectId, action.strategy, action.workloads)
        case 'reset':
          return resetAssignments(projectId)
        case 'changeAssignment':
          return 'assignment' in action.change
            ? unassignExample(projectId, action.change.assignment)
            : assignExample(projectId, action.change.example, action.change.assignee)
      }
    },
    onSuccess: (_, action) => {
      if (action.kind === 'deleteSelected' || action.kind === 'deleteAll') onDeleteSuccess()
      setDialog(undefined)
      return queryClient.invalidateQueries({ queryKey: datasetQueryKey(projectId) })
    },
  })

  function openDialog(kind: DatasetDialogKind) {
    update.reset()
    setDialog(kind)
  }

  function confirmAssignment(strategy: AssignmentStrategy, workloads: AssignmentWorkload[]) {
    if (dialog === 'assign') update.mutate({ kind: dialog, strategy, workloads })
  }

  return {
    members: membership.data ?? [],
    memberLoadError: membership.isError,
    retryMembers: () => void membership.refetch(),
    busy: update.isPending,
    assignmentError: update.isError && update.variables?.kind === 'changeAssignment',
    dialog,
    dialogError: update.isError,
    openDialog,
    closeDialog: () => setDialog(undefined),
    deleteSelected: (ids: number[]) => update.mutate({ kind: 'deleteSelected', ids }),
    deleteAll: () => update.mutate({ kind: 'deleteAll' }),
    resetAssignments: () => update.mutate({ kind: 'reset' }),
    confirmAssignment,
    changeAssignment: (change: AssignmentChange) =>
      update.mutate({ kind: 'changeAssignment', change }),
  }
}
