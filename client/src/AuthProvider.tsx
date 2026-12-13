import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { ApiError, request } from './api'
import type { Session } from './api'
import {
  AuthContext,
  expiration,
  sessionKey,
  storedSession,
} from './auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [{ session, sessionGeneration }, setIdentity] = useState(() => ({
    session: storedSession(),
    sessionGeneration: 0,
  }))
  const [notice, setNotice] = useState('')
  const generation = useRef(0)
  const clear = useCallback((message = '') => {
    generation.current += 1
    try {
      localStorage.removeItem(sessionKey)
    } catch {
      /* In-memory logout still works. */
    }
    setIdentity({ session: null, sessionGeneration: generation.current })
    setNotice(message)
  }, [])
  const expire = useCallback(
    () => clear('Your session has expired. Please log in again.'),
    [clear],
  )
  useEffect(() => {
    if (!session) return
    const owner = generation.current
    const timer = setTimeout(
      () => { if (generation.current === owner) expire() },
      Math.min(expiration(session) - Date.now(), 2147483647),
    )
    const sync = () => {
      if (!storedSession()) clear()
    }
    window.addEventListener('storage', sync)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('storage', sync)
    }
  }, [session, expire, clear])
  const api = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      const owner = generation.current
      try {
        return await request<T>(path, init, session?.token)
      } catch (error) {
        if (error instanceof ApiError && error.status === 401 && generation.current === owner) expire()
        throw error
      }
    },
    [session, expire],
  )
  function login(value: Session) {
    if (expiration(value) <= Date.now())
      throw new Error('Your session has expired. Please log in again.')
    try {
      localStorage.setItem(sessionKey, JSON.stringify(value))
    } catch {
      throw new Error(
        'Browser storage is unavailable. Enable site storage to log in.',
      )
    }
    generation.current += 1
    setIdentity({ session: value, sessionGeneration: generation.current })
    setNotice('')
  }
  return (
    <AuthContext value={{ session, sessionGeneration, notice, login, logout: () => clear(), api }}>
      {children}
    </AuthContext>
  )
}
