import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { request, errorMessage } from './api'
import type { Session } from './api'
import { useAuth } from './auth-context'

export function AuthPage({ register = false }: { register?: boolean }) {
  const { session, login, notice } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [pending, setPending] = useState(false)
  const submitting = useRef(false)
  const destination =
    location.state?.from?.startsWith('/') &&
    !location.state.from.startsWith('//')
      ? location.state.from
      : '/'
  if (session) return <Navigate to={destination} replace />
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (submitting.current) return
    const form = new FormData(e.currentTarget)
    const email = String(form.get('email') ?? '')
    const password = String(form.get('password') ?? '')
    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      [...email].some((character) => {
        const code = character.charCodeAt(0)
        return code < 32 || (code >= 127 && code <= 159)
      })
    ) {
      setError('Enter a valid email address.')
      return
    }
    if (
      !password ||
      password.includes('\0') ||
      new TextEncoder().encode(password).length > 72 ||
      (register && [...password].length < 12)
    ) {
      setError(
        register
          ? 'Use at least 12 characters and at most 72 UTF-8 bytes, without NUL characters.'
          : 'Enter a password of at most 72 UTF-8 bytes, without NUL characters.',
      )
      return
    }
    submitting.current = true
    setPending(true)
    setError('')
    try {
      if (register) {
        await request('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        })
        setSuccess(true)
      } else {
        login(
          await request<Session>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({ email, password }),
          }),
        )
        navigate(destination, { replace: true })
      }
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      submitting.current = false
      setPending(false)
    }
  }
  return (
    <div className="auth-grid">
      <section className="auth-story">
        <span className="eyebrow">GOOD TIMES START HERE</span>
        <h2>
          Make room
          <br />
          for memorable.
        </h2>
        <p>
          Discover something worth stepping out for. Find an event, save your
          seat, and look forward to what’s next.
        </p>
        <div className="ticket-art" aria-hidden="true">
          <span>ADMIT ONE</span>
          <strong>
            Your next
            <br />
            great experience
          </strong>
          <span>DISCOVER · BOOK · BE THERE</span>
        </div>
      </section>
      <section className="panel auth-panel">
        <span className="eyebrow">YOUR NEXT EXPERIENCE AWAITS</span>
        <h1>{register ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">
          {register
            ? 'One account. A world of experiences.'
            : 'Log in to discover events and manage your tickets.'}
        </p>
        {notice && (
          <p className="notice" role="status">
            {notice}
          </p>
        )}
        {success ? (
          <div className="notice" role="status">
            Account created.{' '}
            <Link to="/login" state={location.state}>
              Log in to continue
            </Link>
            .
          </div>
        ) : (
          <form onSubmit={submit} noValidate>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="email"
                required
                disabled={pending}
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete={register ? 'new-password' : 'current-password'}
                required
                aria-describedby={register ? 'password-help' : undefined}
                disabled={pending}
              />
            </label>
            {register && (
              <p id="password-help" className="field-help">
                At least 12 characters, at most 72 UTF-8 bytes.
              </p>
            )}
            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
            <button className="button primary full" disabled={pending}>
              {pending
                ? register
                  ? 'Creating account…'
                  : 'Logging in…'
                : register
                  ? 'Create account'
                  : 'Log in'}
            </button>
          </form>
        )}
        <p className="auth-switch">
          {register ? 'Already have an account?' : 'New here?'}{' '}
          <Link to={register ? '/login' : '/register'} state={location.state}>
            {register ? 'Log in' : 'Create an account'}
          </Link>
        </p>
      </section>
    </div>
  )
}
