export interface User {
  id: string
  email: string
  role: 'USER' | 'ADMIN'
}
export interface Session {
  token: string
  user: User
}
export interface TicketEvent {
  id: string
  eventCode: string
  name: string
  venue: string
  category: string
  startsAt: string
  ticketPricePaise: string
  totalSeats: number
  availableSeats: number
}
export const maxEventSeats = 2147483647
export interface Booking {
  id: string
  eventId: string
  userId: string
  quantity: number
  unitPricePaise: string
  totalPricePaise: string
  status: 'CONFIRMED' | 'CANCELLED'
  bookedAt: string
  cancelledAt: string | null
}
export interface BookingHistory extends Booking {
  event: Omit<TicketEvent, 'totalSeats' | 'availableSeats'>
}

export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
const base = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '')
export async function request<T>(
  path: string,
  init: RequestInit = {},
  token?: string,
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${base}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch (error) {
    if (init.signal?.aborted) throw error
    throw new ApiError(
      'Unable to connect. Check your connection and try again.',
      0,
    )
  }
  if (response.status === 204) return undefined as T
  let data: unknown
  try {
    data = await response.json()
  } catch {
    throw new ApiError(
      'The server returned an unreadable response. Please try again.',
      response.status,
    )
  }
  if (!response.ok)
    throw new ApiError(
      typeof data === 'object' &&
        data &&
        'error' in data &&
        typeof data.error === 'string'
        ? data.error
        : 'Request failed. Please try again.',
      response.status,
    )
  return data as T
}
export function errorMessage(error: unknown) {
  return error instanceof Error
    ? error.message
    : 'Something went wrong. Please try again.'
}
