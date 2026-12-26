import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { tablePageSizes } from '@/utils/pagination'
import { commentsKey, loadComments } from '../api/comments-api'

function readQuery() {
  const params = new URLSearchParams(window.location.search)
  const limit = Number(params.get('limit'))
  const offset = Number(params.get('offset'))
  const legacyField = params.get('sortBy')
  const legacyOrdering =
    legacyField === 'example' || legacyField === 'createdAt'
      ? (params.get('sortDesc') === 'true' ? '-' : '') +
        (legacyField === 'createdAt' ? 'created_at' : legacyField)
      : undefined
  const ordering = params.get('ordering') ?? legacyOrdering ?? '-created_at'
  return {
    q: params.get('q')?.trim() ?? '',
    limit: tablePageSizes.includes(limit) ? limit : tablePageSizes[0],
    offset: Number.isSafeInteger(offset) && offset >= 0 ? offset : 0,
    ordering: /^-?(created_at|example)$/.test(ordering) ? ordering : '-created_at',
  }
}

function queryParams(query: ReturnType<typeof readQuery>) {
  return new URLSearchParams({
    limit: String(query.limit),
    offset: String(query.offset),
    q: query.q,
    ordering: query.ordering,
  })
}

export function useComments(projectId: number) {
  const [query, setQuery] = useState(readQuery)
  const [search, setSearch] = useState(query.q)
  const searchPending = search.trim() !== query.q
  const comments = useQuery({
    queryKey: [...commentsKey(projectId), query],
    queryFn: ({ signal }) => {
      const params = queryParams(query)
      params.set('ordering', query.ordering + ',-id')
      return loadComments(projectId, params, signal)
    },
  })

  useEffect(() => {
    if (!searchPending) return
    const timer = window.setTimeout(
      () => setQuery((current) => ({ ...current, q: search.trim(), offset: 0 })),
      300,
    )
    return () => window.clearTimeout(timer)
  }, [search, searchPending])

  useEffect(() => {
    window.history.replaceState(null, '', `/projects/${projectId}/comments/?${queryParams(query)}`)
  }, [projectId, query])

  const count = comments.data?.count
  const outOfRange = count !== undefined && query.offset > 0 && query.offset >= count
  useEffect(() => {
    if (!outOfRange || comments.isFetching || searchPending) return

    const offset = Math.floor(Math.max(0, count - 1) / query.limit) * query.limit
    const timer = window.setTimeout(() => setQuery((current) => ({ ...current, offset })), 0)
    return () => window.clearTimeout(timer)
  }, [comments.isFetching, count, outOfRange, query.limit, searchPending])

  return {
    query,
    search,
    setSearch,
    comments,
    busy: searchPending || comments.isFetching || outOfRange,
    changeQuery: (update: Partial<Omit<typeof query, 'q'>>) =>
      setQuery((current) => ({ ...current, offset: 0, ...update })),
  }
}
