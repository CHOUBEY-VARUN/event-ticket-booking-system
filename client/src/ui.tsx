import type { ReactNode } from 'react'
import type { TicketEvent } from './api'
import { formatDate } from './format'

export function Feedback({
  loading,
  error,
  retry,
  children,
  loadingText,
}: {
  loading: boolean
  error: string
  retry: () => void
  children: ReactNode
  loadingText: string
}) {
  if (loading)
    return (
      <div className="loading-state" role="status">
        <span className="loading-mark" aria-hidden="true" />
        {loadingText}
      </div>
    )
  if (error)
    return (
      <div className="error">
        <p role="alert">{error}</p>
        <button className="button" onClick={retry}>
          Try again
        </button>
      </div>
    )
  return children
}
export function EventMeta({
  event,
}: {
  event: Pick<TicketEvent, 'startsAt' | 'venue'>
}) {
  return (
    <div className="event-meta">
      <p>
        <span aria-hidden="true">◷</span>
        <time dateTime={event.startsAt}>{formatDate(event.startsAt)}</time>
      </p>
      <p>
        <span aria-hidden="true">⌖</span>
        <span>{event.venue}</span>
      </p>
    </div>
  )
}
export function Empty({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true">
        ↗
      </span>
      <h2>{title}</h2>
      <div className="muted">{children}</div>
    </div>
  )
}
