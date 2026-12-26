import { useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { LoginRequired } from '@/lib/api-client'
import { loadProjectDetails, projectDetailsKey, ProjectUnavailable } from '../api/projects-api'

export function useProjectDetails(projectId: string) {
  const details = useQuery({
    queryKey: projectDetailsKey(projectId),
    queryFn: ({ signal }) => loadProjectDetails(projectId, signal),
  })
  const loginRequired = details.error instanceof LoginRequired

  useEffect(() => {
    if (loginRequired) window.location.replace('/auth/')
  }, [loginRequired])

  return {
    project: details.data?.project,
    isProjectAdmin: details.data?.isProjectAdmin ?? false,
    isPending: details.isPending || loginRequired,
    hasError: details.isError,
    isUnavailable: details.error instanceof ProjectUnavailable,
    retry: details.refetch,
  }
}
