import { queryOptions } from '@tanstack/react-query'

export function annotationQueryOptions<T>(
  kind: string,
  projectId: number,
  exampleId: number | undefined,
  load: (projectId: number, exampleId: number, signal: AbortSignal) => Promise<T>,
) {
  return queryOptions({
    queryKey: [kind, projectId, exampleId],
    enabled: exampleId !== undefined,
    queryFn: ({ signal }) => {
      if (exampleId === undefined) throw new Error('No annotation item selected.')
      return load(projectId, exampleId, signal)
    },
  })
}
