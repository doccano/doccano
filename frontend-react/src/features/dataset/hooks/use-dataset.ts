import { tablePageSizes } from '@/utils/pagination'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { datasetQueryKey, loadExamples } from '../api/dataset-api'

function readQuery() {
  const params = new URLSearchParams(window.location.search)
  const limit = Number(params.get('limit'))
  const offset = Number(params.get('offset'))
  const confirmed = params.get('confirmed') ?? params.get('isChecked')
  const ordering = params.get('ordering') ?? ''
  return {
    q: params.get('q')?.trim() ?? '',
    limit: tablePageSizes.includes(limit) ? limit : 10,
    offset: Number.isSafeInteger(offset) && offset >= 0 ? offset : 0,
    confirmed: confirmed === 'true' || confirmed === 'false' ? confirmed : '',
    label: params.get('label') ?? '',
    ordering:
      /^-?(created_at|updated_at|score|status|text|upload_name|metadata|assignee_name)$/.test(
        ordering,
      )
        ? ordering
        : '',
  }
}

function queryParams(query: ReturnType<typeof readQuery>) {
  const params = new URLSearchParams({
    limit: String(query.limit),
    offset: String(query.offset),
    q: query.q,
  })
  if (query.confirmed) params.set('confirmed', query.confirmed)
  if (query.label) params.set('label', query.label)
  if (query.ordering) params.set('ordering', query.ordering)
  return params
}

function exampleParams(query: ReturnType<typeof readQuery>) {
  const params = queryParams(query)
  const search = query.q.replace(
    /(?:^|\s+)(label|assignee):(?:"([^"]+)"|(\S+))/g,
    (_, key, phrase, word) => {
      if (!params.has(key)) params.set(key, phrase ?? word)
      return ' '
    },
  )
  params.set('q', search.trim())
  return params
}

export function useDataset(projectId: number) {
  const [query, setQuery] = useState(readQuery)
  const [search, setSearch] = useState(query.q)
  const searchPending = search.trim() !== query.q
  const examples = useQuery({
    queryKey: [...datasetQueryKey(projectId), query],
    queryFn: ({ signal }) => loadExamples(projectId, exampleParams(query), signal),
  })

  useEffect(() => {
    if (!searchPending) return
    const timer = window.setTimeout(() => {
      setQuery((current) => ({ ...current, q: search.trim(), offset: 0 }))
    }, 300)
    return () => window.clearTimeout(timer)
  }, [search, searchPending])

  useEffect(() => {
    window.history.replaceState(null, '', `/projects/${projectId}/dataset/?${queryParams(query)}`)
  }, [projectId, query])

  const count = examples.data?.count
  const needsPageCorrection = count !== undefined && query.offset > 0 && query.offset >= count
  useEffect(() => {
    if (!needsPageCorrection || examples.isFetching || searchPending) return

    const offset = Math.floor(Math.max(0, count - 1) / query.limit) * query.limit
    const timer = window.setTimeout(() => setQuery((current) => ({ ...current, offset })), 0)
    return () => window.clearTimeout(timer)
  }, [count, examples.isFetching, needsPageCorrection, query.limit, searchPending])

  return {
    query,
    annotationQuery: exampleParams(query),
    queryString: queryParams(query).toString(),
    search,
    setSearch,
    examples,
    isLoading: searchPending || examples.isFetching || needsPageCorrection,
    changeQuery: (update: Partial<Omit<typeof query, 'q'>>) =>
      setQuery((current) => ({ ...current, offset: 0, ...update })),
  }
}
