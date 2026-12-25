import { LoginRequired } from '@/lib/api-client'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { loadProfile, logoutSession } from '../api/session-api'

export function useSession() {
  const session = useQuery({
    queryKey: ['session'],
    queryFn: ({ signal }) => loadProfile(signal),
    staleTime: Infinity,
  })
  const logout = useMutation({
    mutationFn: logoutSession,
    onSuccess: () => window.location.assign('/'),
  })

  useEffect(() => {
    if (session.error instanceof LoginRequired) window.location.replace('/auth/')
  }, [session.error])

  const profile = session.data
  return {
    profile,
    loadError: session.isError && !(session.error instanceof LoginRequired),
    retry: () => void session.refetch(),
    logoutError: logout.isError,
    account: profile && {
      username: profile.username,
      busy: logout.isPending || logout.isSuccess,
      onLogout: () => logout.mutate(),
    },
  }
}
