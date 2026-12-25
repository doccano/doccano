import { useIsMutating, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import type { LabelKind } from '@/features/projects/types'
import { deleteProjectLabelsKey, loadProjectLabels, projectLabelsKey } from '../api/labels-api'
import { labelShortcut, type LabelSort, type LabelSortField } from '../utils'

export function useLabelList(projectId: number, kind: LabelKind) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<LabelSort>({ field: 'text', descending: false })
  const [selection, setSelection] = useState<number[]>([])
  const [limit, setLimit] = useState(10)
  const [page, setPage] = useState(0)
  const queryKey = [...projectLabelsKey(projectId), kind]
  const labels = useQuery({
    queryKey,
    queryFn: ({ signal }) => loadProjectLabels(projectId, kind, signal),
  })
  const deleting = useIsMutating({ mutationKey: deleteProjectLabelsKey(projectId, kind) }) > 0
  const allLabels = labels.data ?? []
  const selected = allLabels.filter(({ id }) => selection.includes(id))
  const needle = search.trim().toLocaleLowerCase()
  const filtered = allLabels.filter((item) =>
    [item.text, labelShortcut(item), item.background_color].some((value) =>
      value.toLocaleLowerCase().includes(needle),
    ),
  )
  filtered.sort((left, right) => {
    const key = (item: typeof left) =>
      sort.field === 'suffix_key' ? labelShortcut(item) : item[sort.field]
    const compared = key(left).localeCompare(key(right))
    return (sort.descending ? -compared : compared) || left.id - right.id
  })
  const activePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / limit) - 1))
  const offset = activePage * limit
  const rows = filtered.slice(offset, offset + limit)

  function clearSelection() {
    setSelection([])
  }

  function changeSearch(value: string) {
    setSearch(value)
    clearSelection()
    setPage(0)
  }

  function changeSort(field: LabelSortField) {
    setSort({ field, descending: sort.field === field && !sort.descending })
    setPage(0)
  }

  function changeLimit(value: number) {
    setLimit(value)
    setPage(0)
  }

  return {
    labels,
    allLabels,
    selected,
    selection,
    setSelection,
    clearSelection,
    search,
    changeSearch,
    hasSearch: Boolean(needle),
    sort,
    changeSort,
    rows,
    busy: labels.isFetching || deleting,
    changeLimit,
    pagination: {
      count: filtered.length,
      limit,
      offset,
      changeOffset: (offset: number) => setPage(offset / limit),
    },
  }
}
