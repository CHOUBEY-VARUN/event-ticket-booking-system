import {DatabaseError} from 'pg';
import {AuthError} from '../auth/errors';
import type {Database} from '../auth/users';
import {eventTransaction} from '../events/transaction';
import {inventoryRequest,lockUpcomingEvent} from '../events/inventory';

export async function book(db: Database, rawId: unknown, userId: string, body: unknown) {
  const {id,quantity}=inventoryRequest(rawId,body);
  return eventTransaction(db, async client => {
    const event=await lockUpcomingEvent(client,id);
    if (quantity>event.available_seats) throw new AuthError(409,'Insufficient available seats');
    const total=BigInt(event.ticket_price_paise)*BigInt(quantity);
    if (total>9223372036854775807n) throw new AuthError(400,'Booking total exceeds the supported limit');
    await client.query('UPDATE events SET available_seats=available_seats-$2, updated_at=clock_timestamp() WHERE id=$1',[id,quantity]);
    const result=await client.query(`
      INSERT INTO bookings(user_id,event_id,quantity,unit_price_paise,booked_at)
      VALUES($1,$2,$3,$4,clock_timestamp())
      RETURNING id,user_id AS "userId",event_id AS "eventId",quantity,
                unit_price_paise AS "unitPricePaise",total_price_paise AS "totalPricePaise",
                status,booked_at AS "bookedAt",cancelled_at AS "cancelledAt"
    `,[userId,id,quantity,event.ticket_price_paise]);
    return result.rows[0];
  }).catch((error: unknown) => {
    if (error instanceof DatabaseError && error.code==='23503' && error.constraint==='bookings_user_id_fkey')
      throw new AuthError(401,'Authentication required');
    throw error;
  });
}
