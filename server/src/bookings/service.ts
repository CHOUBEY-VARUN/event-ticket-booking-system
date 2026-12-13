import {DatabaseError} from 'pg';
import {AuthError} from '../auth/errors';
import type {Database} from '../auth/users';
import {eventTransaction} from '../events/transaction';
import {inventoryRequest,lockUpcomingEvent} from '../events/inventory';
import {identifier,money} from '../events/validation';
import {lockActiveEvent} from '../events/persistence';

const bookingColumns=`b.id,b.user_id AS "userId",b.event_id AS "eventId",b.quantity,
  b.unit_price_paise AS "unitPricePaise",b.total_price_paise AS "totalPricePaise",
  b.status,b.booked_at AS "bookedAt",b.cancelled_at AS "cancelledAt"`;

export async function history(db: Database,userId: string) {
  const {rows}=await db.query(`SELECT ${bookingColumns},
    e.event_code AS "eventCode",e.name AS "eventName",e.venue AS "eventVenue",
    e.category AS "eventCategory",e.starts_at AS "eventStartsAt",
    e.ticket_price_paise AS "eventTicketPricePaise"
    FROM bookings b JOIN events e ON e.id=b.event_id
    WHERE b.user_id=$1 ORDER BY b.booked_at DESC,b.id DESC`,[userId]);
  return rows.map(({eventCode,eventName,eventVenue,eventCategory,eventStartsAt,eventTicketPricePaise,...booking})=>({
    ...booking,event:{id:booking.eventId,eventCode,name:eventName,venue:eventVenue,
      category:eventCategory,startsAt:eventStartsAt,ticketPricePaise:eventTicketPricePaise}
  }));
}

export async function cancel(db: Database,rawId: unknown,userId: string) {
  const id=identifier(rawId);
  return eventTransaction(db,async client=>{
    // This lookup only discovers the event. All mutable checks follow its lock.
    // Scope discovery to the authenticated owner so foreign bookings are
    // indistinguishable from missing bookings. The row is still re-read and
    // ownership-checked after the event-first lock below.
    const lookup=await client.query('SELECT event_id FROM bookings WHERE id=$1 AND user_id=$2',[id,userId]);
    if(!lookup.rowCount)throw new AuthError(404,'Booking not found');
    const eventId=lookup.rows[0].event_id as string;
    if(!await lockActiveEvent(client,eventId))throw new AuthError(404,'Event not found');
    const result=await client.query(`SELECT ${bookingColumns} FROM bookings b WHERE b.id=$1 FOR UPDATE`,[id]);
    const booking=result.rows[0];
    if(!booking)throw new AuthError(404,'Booking not found');
    if(booking.userId!==userId)throw new AuthError(404,'Booking not found');
    if(booking.status==='CANCELLED')throw new AuthError(409,'Booking already cancelled');
    // Recheck the clock after both locks, including a wait on the booking row.
    const state=await client.query('SELECT starts_at > clock_timestamp() AS upcoming,available_seats,total_seats FROM events WHERE id=$1',[eventId]);
    const event=state.rows[0];
    if(!event.upcoming)throw new AuthError(409,'Event has started');
    if(event.available_seats+booking.quantity>event.total_seats)throw new AuthError(409,'Inventory exceeds event capacity');
    const updated=await client.query(`UPDATE bookings b SET status='CANCELLED',cancelled_at=clock_timestamp()
      WHERE b.id=$1 RETURNING ${bookingColumns}`,[id]);
    await client.query('UPDATE events SET available_seats=available_seats+$2,updated_at=clock_timestamp() WHERE id=$1',[eventId,booking.quantity]);
    return updated.rows[0];
  });
}

export async function book(db: Database, rawId: unknown, userId: string, body: unknown) {
  if (!body || typeof body!=='object' || Array.isArray(body) || !('quotedUnitPricePaise' in body))
    throw new AuthError(400,'Expected a quantity and quoted unit price in paise');
  const {quotedUnitPricePaise,...inventory}=body;
  const {id,quantity}=inventoryRequest(rawId,inventory);
  const acceptedPrice=money(quotedUnitPricePaise);
  return eventTransaction(db, async client => {
    const event=await lockUpcomingEvent(client,id);
    if (event.ticket_price_paise!==acceptedPrice)
      throw new AuthError(409,'Ticket price changed. Review the updated price and confirm again.');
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
