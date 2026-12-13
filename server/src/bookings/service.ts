import type {Database} from '../auth/users';
import {eventTransaction} from '../events/transaction';
import {lockActiveEvent} from '../events/persistence';

export async function book(db: Database, id: string, userId: string, quantity: number) {
  return eventTransaction(db, async client => {
    await lockActiveEvent(client,id);
    const {rows:[event]}=await client.query('SELECT ticket_price_paise FROM events WHERE id=$1',[id]);
    await client.query('UPDATE events SET available_seats=available_seats-$2, updated_at=clock_timestamp() WHERE id=$1',[id,quantity]);
    const result=await client.query(`
      INSERT INTO bookings(user_id,event_id,quantity,unit_price_paise,booked_at)
      VALUES($1,$2,$3,$4,clock_timestamp())
      RETURNING id,user_id AS "userId",event_id AS "eventId",quantity,
                unit_price_paise AS "unitPricePaise",total_price_paise AS "totalPricePaise",
                status,booked_at AS "bookedAt",cancelled_at AS "cancelledAt"
    `,[userId,id,quantity,event.ticket_price_paise]);
    return result.rows[0];
  });
}
