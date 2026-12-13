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

function changedSession(previous: Session | null, replacement: Session) {
  return (
    previous?.token !== replacement.token ||
    previous.user.email !== replacement.user.email
  )
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [{ session, sessionGeneration }, setIdentity] = useState(() => ({
    session: storedSession(),
    sessionGeneration: 0,
  }))
  const [notice, setNotice] = useState('')
  const generation = useRef(0)
  const replace = useCallback((value: Session | null, message = '') => {
    setIdentity({ session: value, sessionGeneration: ++generation.current })
    setNotice(message)
  }, [])
  const clear = useCallback(
    (message = '') => {
      try {
        localStorage.removeItem(sessionKey)
      } catch {
        /* In-memory logout still works. */
      }
      replace(null, message)
    },
    [replace],
  )
  const expire = useCallback(() => {
    // Storage can already contain another tab's login before its event arrives.
    const stored = storedSession()
    if (stored && changedSession(session, stored)) replace(stored)
    else clear('Your session has expired. Please log in again.')
  }, [clear, replace, session])
  useEffect(() => {
    if (!session) return
    const timer = setTimeout(
      () => {
        if (generation.current === sessionGeneration) expire()
      },
      Math.min(expiration(session) - Date.now(), 2147483647),
    )
    const sync = (event: StorageEvent) => {
      if (event.key !== sessionKey && event.key !== null) return
      const stored = storedSession()
      if (!stored) clear()
      else if (changedSession(session, stored)) replace(stored)
    }
    window.addEventListener('storage', sync)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('storage', sync)
    }
  }, [session, sessionGeneration, expire, clear, replace])
  const api = useCallback(
    async <T,>(path: string, init?: RequestInit): Promise<T> => {
      try {
        return await request<T>(path, init, session?.token)
      } catch (error) {
        if (
          error instanceof ApiError &&
          error.status === 401 &&
          generation.current === sessionGeneration
        )
          expire()
        throw error
      }
    },
    [session, sessionGeneration, expire],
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
    replace(value)
  }
  return (
    <AuthContext
      value={{
        session,
        sessionGeneration,
        notice,
        login,
        logout: () => clear(),
        api,
      }}
    >
      {children}
    </AuthContext>
  )
}
