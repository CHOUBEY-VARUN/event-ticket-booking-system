import { useEffect, useId, useRef, useState } from 'react'
import {
  Link,
  NavLink,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from 'react-router-dom'
import { AuthProvider } from './AuthProvider'
import { AuthPage } from './AuthPage'
import { EventsPage } from './EventsPage'
import { EventPage } from './EventPage'
import { BookingsPage } from './BookingsPage'
import { useAuth } from './auth-context'
import { AdminEventsPage } from './AdminEventsPage'

const adminEventsPath = '/admin/events'
const pageTitles: Record<string, string> = {
  '/bookings': 'My bookings',
  '/login': 'Log in',
  '/register': 'Create account',
  [adminEventsPath]: 'Manage events',
}

function AdminEventsRoute() {
  const { session, sessionGeneration } = useAuth()
  if (session?.user.role !== 'ADMIN')
    return (
      <section className="empty">
        <h1>Access denied</h1>
        <p role="alert">Administrator access required.</p>
        <Link to="/">Back to discover</Link>
      </section>
    )
  return <AdminEventsPage key={sessionGeneration} />
}

function Protected() {
  const { session } = useAuth()
  const location = useLocation()
  return session ? (
    <Outlet />
  ) : (
    <Navigate
      to="/login"
      replace
      state={{ from: location.pathname + location.search }}
    />
  )
}
function Account({ email, logout }: { email: string; logout: () => void }) {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  const id = useId()
  const parts = email.split('@')[0].split(/[^\p{L}\p{N}]+/u).filter(Boolean)
  const initials = (parts.length > 1
    ? parts.slice(0, 2).map((part) => Array.from(part)[0]).join('')
    : Array.from(parts[0] ?? email).slice(0, 2).join('')).toUpperCase()
  return (
    <div className="account"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
      }}
      onKeyDown={(event) => {
        if (open && event.key === 'Escape') {
          event.stopPropagation()
          setOpen(false)
          trigger.current?.focus()
        }
      }}
    >
      <button ref={trigger} type="button" className="account-trigger" aria-label="Account"
        aria-expanded={open} aria-controls={open ? id : undefined}
        onClick={() => setOpen(!open)}>
        <span className="avatar" aria-hidden="true">{initials}</span>
        <span className="account-label">Account</span>
      </button>
      {open && (
        <div className="panel account-panel" id={id}>
          <p className="account-email">{email}</p>
          <button className="button full" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  )
}

function Layout() {
  const { session, sessionGeneration, logout } = useAuth()
  const location = useLocation()
  const eventRoute = location.pathname.startsWith('/events/')
  useEffect(() => {
    document.getElementById('main')?.focus()
    document.title = `${pageTitles[location.pathname] ?? (eventRoute ? 'Event details' : 'Discover events')} · FrontRow`
  }, [location.pathname, eventRoute])
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="FrontRow home">
            FrontRow<span aria-hidden="true">.</span>
          </Link>
          {session ? (
              <nav aria-label="Main navigation">
                <NavLink to="/" end className={eventRoute ? 'active' : undefined}>
                  Discover
                </NavLink>
                <NavLink to="/bookings" aria-label="My bookings">
                  <span className="desktop-label">My&nbsp;</span>Bookings
                </NavLink>
                {session.user.role === 'ADMIN' && (
                  <NavLink to={adminEventsPath} aria-label="Manage events">Admin</NavLink>
                )}
                <Account key={`${sessionGeneration}:${location.pathname}`} email={session.user.email} logout={logout} />
              </nav>
          ) : null}
        </div>
      </header>
      <main id="main" tabIndex={-1} className={`container ${session ? 'signed-in' : ''}`}>
        <Outlet key={sessionGeneration} />
      </main>
    </>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route path="login" element={<AuthPage key="login" />} />
          <Route
            path="register"
            element={<AuthPage key="register" register />}
          />
          <Route element={<Protected />}>
            <Route index element={<EventsPage />} />
            <Route path="events/:id" element={<EventPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path={adminEventsPath} element={<AdminEventsRoute />} />
          </Route>
          <Route
            path="*"
            element={
              <section className="empty">
                <h1>Page not found</h1>
                <p>This page may have moved.</p>
                <Link to="/">Back to discover</Link>
              </section>
            }
          />
        </Route>
      </Routes>
    </AuthProvider>
  )
}
