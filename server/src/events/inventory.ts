import type {Database} from '../auth/users';
import {eventTransaction} from './transaction';
import type {PoolClient} from 'pg';
import {AuthError} from '../auth/errors';
import {identifier} from './validation';
import {columns,lockActiveEvent} from './persistence';

export const maxSeats=2147483647;
export function inventoryRequest(rawId: unknown, body: unknown) {
  const id=identifier(rawId);
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).length !== 1 || !('quantity' in body))
    throw new AuthError(400,'Expected a quantity');
  const {quantity}=body;
  if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity<1 || quantity>maxSeats)
    throw new AuthError(400,'Invalid quantity');
  return {id,quantity};
}

export async function lockUpcomingEvent(client: PoolClient,id: string) {
  if (!await lockActiveEvent(client,id)) throw new AuthError(404,'Event not found');
  // A separate statement sees the clock after any wait for the event lock.
  const {rows:[event]}=await client.query(
    'SELECT ticket_price_paise,available_seats,total_seats,starts_at > clock_timestamp() AS upcoming FROM events WHERE id=$1',[id]);
  if (!event.upcoming) throw new AuthError(409,'Event has started');
  return event;
}
export async function addSeats(db: Database,rawId: unknown,body: unknown) {
  const {id,quantity}=inventoryRequest(rawId,body);
  return eventTransaction(db,async client=>{
    const event=await lockUpcomingEvent(client,id);
    // available_seats <= total_seats, so this bound protects both additions.
    if (event.total_seats+quantity>maxSeats) throw new AuthError(400,'Capacity exceeds the supported limit');
    const result=await client.query(`UPDATE events SET total_seats=total_seats+$2,
      available_seats=available_seats+$2,updated_at=clock_timestamp()
      WHERE id=$1 RETURNING ${columns}`,[id,quantity]);
    return result.rows[0];
  });
}
