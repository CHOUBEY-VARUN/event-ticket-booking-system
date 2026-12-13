import { useCallback, useEffect, useMemo, useState } from 'react'
import { useAuth } from './auth-context'
import { errorMessage } from './api'

// Each request owns its result. Abort saves work; identity also guards transports that ignore it.
export function useResource<T>(path: string | null, retainDuringRefresh = false) {
  const { api } = useAuth()
  const [revision, setRevision] = useState(0)
  const key = useMemo(() => ({ api, path, revision }), [api, path, revision])
  const [state, setState] = useState<{
    key: typeof key | null
    data: T | null
    error: string
  }>({ key: null, data: null, error: '' })
  useEffect(() => {
    if (path === null) return
    const controller = new AbortController()
    void api<T>(path, { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data, error: '' })
      })
      .catch((error) => {
        if (!controller.signal.aborted)
          setState({ key, data: null, error: errorMessage(error) })
      })
    return () => controller.abort()
  }, [api, path, key])
  const refresh = useCallback(() => setRevision((value) => value + 1), [])
  const loading = path !== null && state.key !== key
  const retain = retainDuringRefresh && state.key?.api === api && state.key.path === path
  return {
    data: path === null || (loading && !retain) ? null : state.data,
    error: path === null || loading ? '' : state.error,
    loading,
    refresh,
  }
}
export function useNow() {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [])
  return now
}
