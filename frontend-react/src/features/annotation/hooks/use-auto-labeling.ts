import { autoLabelingTasksForProject } from '@/features/auto-labeling/utils'
import { datasetQueryKey } from '@/features/dataset/api/dataset-api'
import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import {
  loadAutoLabelingStatus,
  runAutoLabeling,
} from '@/features/auto-labeling/api/auto-labeling-api'
import { LoginRequired } from '@/lib/api-client'
import type { useAnnotationDocuments } from './use-annotation-documents'

const annotationKeys = { Category: 'categories', Span: 'spans', Text: 'text-annotations' } as const

export function useAutoLabeling(
  { projectId, example, documents, navigation }: ReturnType<typeof useAnnotationDocuments>,
  projectType: string,
  editing: boolean,
) {
  const client = useQueryClient()
  const tasks = autoLabelingTasksForProject(projectType)
  const [enabled, setEnabled] = useState(false)
  const attempted = useRef(new Set<number>())
  const availability = useQuery({
    queryKey: ['auto-labeling-status', projectId],
    queryFn: tasks.length ? ({ signal }) => loadAutoLabelingStatus(projectId, signal) : skipToken,
  })
  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: (exampleId: number) => runAutoLabeling(projectId, exampleId),
    retry: false,
    onError: (failure) => {
      setEnabled(false)
      if (failure instanceof LoginRequired) window.location.replace('/auth/')
    },
    onSettled: (_, __, exampleId) =>
      Promise.all([
        ...tasks.map(({ type }) =>
          client.invalidateQueries({ queryKey: [annotationKeys[type], projectId, exampleId] }),
        ),
        client.invalidateQueries({ queryKey: datasetQueryKey(projectId) }),
        client.invalidateQueries({ queryKey: ['project-metrics', projectId] }),
      ]),
  })

  const configured = availability.data?.configured === true
  const active = enabled && configured
  const exampleId = example?.id
  const ready =
    !navigation.isPending && !documents.isFetching && !documents.isError && !example?.is_confirmed

  useEffect(() => {
    if (
      !active ||
      !ready ||
      editing ||
      isPending ||
      exampleId === undefined ||
      attempted.current.has(exampleId)
    )
      return
    attempted.current.add(exampleId)
    mutate(exampleId)
  }, [active, editing, exampleId, isPending, mutate, ready])

  function toggle() {
    if (active) setEnabled(false)
    else if (configured && !editing && !isPending) {
      attempted.current.clear()
      reset()
      setEnabled(true)
    }
  }

  return {
    supported: tasks.length > 0,
    configured,
    checking: availability.isPending,
    checkFailed: availability.isError,
    enabled: active,
    busy: isPending,
    error,
    toggle,
  }
}
