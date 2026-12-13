import { useCallback, useEffect, useState } from 'react'
import { useAuth } from './auth-context'
import { errorMessage } from './api'

// Abort for transport efficiency, plus an explicit guard for transports that ignore abort.
export function useResource<T>(path: string) {
  const { api } = useAuth()
  const [revision, setRevision] = useState(0)
  const [state, setState] = useState<{ data: T | null; loading: boolean; error: string }>({ data: null, loading: true, error: '' })
  useEffect(() => {
    const controller = new AbortController()
    setState(previous => ({ ...previous, loading: true, error: '' }))
    void api<T>(path, { signal: controller.signal }).then(data => {
      if (!controller.signal.aborted) setState({ data, loading: false, error: '' })
    }).catch(error => {
      if (!controller.signal.aborted) setState(previous => ({ ...previous, loading: false, error: errorMessage(error) }))
    })
    return () => controller.abort()
  }, [api, path, revision])
  const refresh = useCallback(() => setRevision(value => value + 1), [])
  return { ...state, refresh }
}
export function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer) }, [])
  return now
}
