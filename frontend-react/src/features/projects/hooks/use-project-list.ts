import { useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { projectsQueryKey, loadProjects } from '../api/projects-api'
import { LoginRequired } from '@/lib/api-client'
import { projectUrl, readQuery } from '../project-query'

export function useProjectList() {
  const [query, setQuery] = useState(readQuery)
  const [search, setSearch] = useState(query.q)
  const searchTerm = search.trim()
  const searchPending = searchTerm !== query.q

  const projects = useQuery({
    queryKey: [...projectsQueryKey, query],
    queryFn: ({ signal }) =>
      loadProjects(
        new URLSearchParams({
          q: query.q,
          limit: String(query.limit),
          offset: String(query.offset),
          ordering: query.ordering + ',id',
        }),
        signal,
      ),
  })

  useEffect(() => {
    if (!searchPending) return

    const timer = window.setTimeout(() => {
      const nextQuery = { ...query, q: searchTerm, offset: 0 }
      window.history.replaceState(null, '', projectUrl(nextQuery, 0))
      setQuery(nextQuery)
    }, 300)

    return () => window.clearTimeout(timer)
  }, [query, searchPending, searchTerm])

  const { data, error, isFetching, isSuccess } = projects
  useEffect(() => {
    if (error instanceof LoginRequired) window.location.replace('/auth/')
  }, [error])

  const needsPageCorrection = isSuccess && !data.results.length && query.offset > 0
  useEffect(() => {
    if (searchPending || isFetching || !needsPageCorrection) return

    const lastPage = Math.floor(Math.max(0, data.count - 1) / query.limit)
    const offset = lastPage * query.limit
    const timer = window.setTimeout(() => {
      const nextQuery = { ...query, offset }
      window.history.replaceState(null, '', projectUrl(nextQuery, offset))
      setQuery(nextQuery)
    }, 0)

    return () => window.clearTimeout(timer)
  }, [data, isFetching, needsPageCorrection, query, searchPending])

  return {
    query,
    search,
    setSearch,
    projects,
    isLoading: searchPending || isFetching || needsPageCorrection,
  }
}
