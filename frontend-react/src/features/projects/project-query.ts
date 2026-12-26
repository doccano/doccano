export const columns = [
  { key: 'name', field: 'name', label: ['generic.name', 'Name'] as const },
  { key: 'description', field: null, label: ['generic.description', 'Description'] as const },
  { key: 'projectType', field: 'project_type', label: ['generic.type', 'Type'] as const },
  { key: 'createdAt', field: 'created_at', label: ['react.created', 'Created'] as const },
  { key: 'author', field: 'created_by', label: ['react.author', 'Author'] as const },
  { key: 'tags', field: null, label: ['react.tags', 'Tags'] as const },
]
const defaultOrdering = '-created_at'
export const pageSizes = [10, 50, 100]

export function readQuery() {
  const params = new URLSearchParams(window.location.search)
  const limit = Number(params.get('limit'))
  const offset = Number(params.get('offset'))
  const legacyField = columns.find(({ key }) => key === params.get('sortBy'))?.field
  const legacyOrdering = legacyField && (params.get('sortDesc') === 'true' ? '-' : '') + legacyField
  const ordering = params.get('ordering') ?? legacyOrdering ?? defaultOrdering
  return {
    q: params.get('q')?.trim() ?? '',
    limit: pageSizes.includes(limit) ? limit : pageSizes[0],
    offset: Number.isSafeInteger(offset) && offset >= 0 ? offset : 0,
    ordering: columns.some(({ field }) => field === ordering.replace(/^-/, ''))
      ? ordering
      : defaultOrdering,
  }
}

export type ProjectQuery = ReturnType<typeof readQuery>

export function projectUrl(query: ProjectQuery, offset: number) {
  const params = new URLSearchParams({
    q: query.q,
    limit: String(query.limit),
    offset: String(offset),
    ordering: query.ordering,
  })
  return '/projects/?' + params
}
