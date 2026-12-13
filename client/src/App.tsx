import { useEffect } from 'react'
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
function Layout() {
  const { session, logout } = useAuth()
  const location = useLocation()
  useEffect(() => {
    document.getElementById('main')?.focus()
    document.title = `${pageTitles[location.pathname] ?? 'Discover events'} · Gather`
  }, [location.pathname])
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <div className="header-inner">
          <Link className="brand" to="/" aria-label="Gather home">
            <span className="brand-icon" aria-hidden="true">
              g.
            </span>
            gather
          </Link>
          {session ? (
            <>
              <nav aria-label="Main navigation">
                <NavLink to="/" end>
                  Discover
                </NavLink>
                <NavLink to="/bookings">My bookings</NavLink>
                {session.user.role === 'ADMIN' && (
                  <NavLink to={adminEventsPath}>Manage events</NavLink>
                )}
              </nav>
              <div className="account">
                <span className="account-email" title={session.user.email}>
                  {session.user.email}
                </span>
                <button className="button subtle" onClick={logout}>
                  Log out
                </button>
              </div>
            </>
          ) : (
            <span className="header-tagline">
              Experiences worth being there for.
            </span>
          )}
        </div>
      </header>
      <main id="main" tabIndex={-1} className="container">
        <Outlet />
      </main>
      <footer className="site-footer">
        <span className="brand-small">gather.</span>
        <span>A little less scrolling. A little more living.</span>
        <span>Event Ticket Booking System</span>
      </footer>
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
