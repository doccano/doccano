import {
  hashKey,
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { loadAnnotationProgress } from '../api/annotation-api'
import { loadExamples, locateExample } from '@/features/dataset/api/dataset-api'

function positiveInteger(value: string | null) {
  const number = Number(value)
  return Number.isSafeInteger(number) && number > 0 ? number : undefined
}

function readLocation() {
  const params = new URLSearchParams(window.location.search)
  const status = params.get('confirmed') ?? params.get('isChecked')
  return {
    page: positiveInteger(params.get('page')) ?? 1,
    exampleId: positiveInteger(params.get('example')),
    search: params.get('q') ?? '',
    status: status === 'true' || status === 'false' ? status : '',
    label: params.get('label') ?? '',
    assignee: params.get('assignee') ?? '',
    ordering: params.get('ordering') ?? '',
  }
}

function exampleFilters({
  search,
  status,
  label,
  assignee,
  ordering,
}: ReturnType<typeof readLocation>) {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries({
    q: search,
    confirmed: status,
    label,
    assignee,
    ordering,
  })) {
    if (value) params.set(key, value)
  }
  return params
}

function writeLocation(location: ReturnType<typeof readLocation>) {
  const params = exampleFilters(location)
  params.set('page', String(location.page))
  if (location.exampleId !== undefined) params.set('example', String(location.exampleId))
  window.history.replaceState(null, '', `?${params}`)
}

type AnnotationLocation = ReturnType<typeof readLocation>

async function loadDocument(projectId: number, location: AnnotationLocation, signal: AbortSignal) {
  const { page, exampleId } = location
  const params = exampleFilters(location)
  params.set('offset', String(page - 1))
  params.set('limit', '1')
  const result = await loadExamples(projectId, params, signal)
  if (exampleId !== undefined && result.results[0]?.id !== exampleId) {
    const { offset } = await locateExample(projectId, params, exampleId, signal)
    if (offset === null)
      return { ...result, results: [], page: Math.min(page, Math.max(result.count, 1)) }
    params.set('offset', String(offset))
    const updated = await loadExamples(projectId, params, signal)
    return {
      ...updated,
      results: updated.results.filter(({ id }) => id === exampleId),
      page: offset + 1,
    }
  }
  const lastPage = Math.max(result.count, 1)
  if (page <= lastPage || !result.count) return { ...result, page: Math.min(page, lastPage) }
  params.set('offset', String(lastPage - 1))
  return { ...(await loadExamples(projectId, params, signal)), page: lastPage }
}

export function useAnnotationDocuments(
  projectId: number,
  prepareAnnotations: (client: QueryClient, exampleId: number) => Promise<unknown>,
) {
  const client = useQueryClient()
  const [location, setLocation] = useState(readLocation)
  const { page } = location
  const examplesKey = ['annotation-examples', projectId]
  const progressKey = ['annotation-progress', projectId]

  function documentOptions(target: AnnotationLocation, prepareReplacement = false) {
    const queryKey = [...examplesKey, target]
    return queryOptions({
      queryKey,
      queryFn: async ({ signal }) => {
        const result = await loadDocument(projectId, target, signal)
        if (prepareReplacement) {
          const previous = client.getQueryData<Awaited<ReturnType<typeof loadDocument>>>(queryKey)
          const previousId = previous?.results[0]?.id
          const nextId = result.results[0]?.id
          // Confirming an item may change the current result when a status filter is applied.
          if (previousId !== undefined && nextId !== undefined && previousId !== nextId) {
            await prepareAnnotations(client, nextId)
          }
        }
        return result
      },
    })
  }

  const navigation = useMutation({
    mutationFn: async (destination: AnnotationLocation) => {
      const data = await client.fetchQuery(documentOptions(destination))
      const exampleId = data.results[0]?.id
      if (exampleId !== undefined) await prepareAnnotations(client, exampleId)
      return { destination, page: data.page, exampleId }
    },
    retry: false,
  })

  function navigate(next: AnnotationLocation) {
    const destination = { ...next, exampleId: undefined }
    if (navigation.isPending || hashKey([destination]) === hashKey([location])) return
    navigation.mutate(destination, {
      onSuccess: ({ destination, page }) => {
        writeLocation({ ...destination, page })
        setLocation(destination)
      },
    })
  }

  // Navigation has already fetched the destination. Reuse that data on the first render.
  const prepared = navigation.data?.destination === location
  const documents = useQuery({
    ...documentOptions(location, true),
    staleTime: prepared ? Infinity : 0,
  })
  const resetNavigation = navigation.reset
  useEffect(() => {
    if (prepared) resetNavigation()
  }, [prepared, resetNavigation])
  const example = documents.data?.results[0]
  const total = documents.data?.count
  const currentPage = documents.data?.page ?? page
  useEffect(() => {
    if (currentPage !== page) writeLocation({ ...location, page: currentPage })
  }, [currentPage, location, page])

  const progress = useQuery({
    queryKey: progressKey,
    queryFn: ({ signal }) => loadAnnotationProgress(projectId, signal),
  })
  async function refreshConfirmation() {
    await Promise.all([
      client.invalidateQueries({ queryKey: examplesKey }),
      client.invalidateQueries({ queryKey: progressKey }),
    ])
  }

  return {
    projectId,
    location: { ...location, page: currentPage },
    navigate,
    navigation,
    annotationStaleTime: prepared && navigation.data?.exampleId === example?.id ? Infinity : 0,
    documents,
    example,
    total,
    progress,
    refreshConfirmation,
  }
}
