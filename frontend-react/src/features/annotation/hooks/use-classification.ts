import { datasetQueryKey } from '@/features/dataset/api/dataset-api'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { changeAnnotation, loadCategories } from '../api/annotation-api'
import { annotationQueryOptions } from '../api/annotation-queries'
import type { AnnotationChange } from '../types'
import { loadProjectLabels, projectLabelsKey } from '@/features/labels/api/labels-api'
import { useAnnotationDocuments } from './use-annotation-documents'

export function useClassification(projectId: number) {
  const client = useQueryClient()
  const categoriesOptions = (id: number | undefined) =>
    annotationQueryOptions('categories', projectId, id, loadCategories)
  const workspace = useAnnotationDocuments(projectId, (client, id) =>
    client.fetchQuery(categoriesOptions(id)),
  )
  const { example } = workspace
  const labels = useQuery({
    queryKey: [...projectLabelsKey(projectId), 'category'],
    queryFn: ({ signal }) => loadProjectLabels(projectId, 'category', signal),
  })
  const categories = useQuery({
    ...categoriesOptions(example?.id),
    staleTime: workspace.annotationStaleTime,
  })
  const mutation = useMutation({
    mutationFn: ({ exampleId, change }: { exampleId: number; change: AnnotationChange }) =>
      changeAnnotation(projectId, exampleId, change),
    onSettled: async (_, __, { exampleId, change }) => {
      if (change.action === 'confirm') {
        await workspace.refreshConfirmation()
      } else {
        await client.invalidateQueries({ queryKey: ['categories', projectId, exampleId] })
      }
      await Promise.all([
        client.invalidateQueries({ queryKey: datasetQueryKey(projectId) }),
        client.invalidateQueries({ queryKey: ['project-metrics', projectId] }),
      ])
    },
  })

  return { workspace, labels, categories, mutation }
}
