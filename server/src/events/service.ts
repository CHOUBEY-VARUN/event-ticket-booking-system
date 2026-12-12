import type {Database} from '../auth/users';
import {AuthError} from '../auth/errors';
import {metadata,capacity,identifier} from './validation';
import {insertEvent,columns} from './persistence';
import {eventTransaction} from './transaction';
export async function deleteEvent(db: Database, rawId: unknown) {
  const id=identifier(rawId);
  await eventTransaction(db,async client=>{
    const event=await client.query('SELECT id FROM events WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[id]);
    if(!event.rowCount)throw new AuthError(404,'Event not found');
    const confirmed=await client.query("SELECT 1 FROM bookings WHERE event_id=$1 AND status='CONFIRMED' LIMIT 1",[id]);
    if(confirmed.rowCount)throw new AuthError(409,'Event has confirmed bookings');
    await client.query('UPDATE events SET deleted_at=clock_timestamp(),updated_at=clock_timestamp() WHERE id=$1',[id]);
  });
}
export async function updateEvent(db: Database, rawId: unknown, body: unknown) {
  const id=identifier(rawId),data=metadata(body);
  try {
    return await eventTransaction(db,async client=>{
      const existing=await client.query('SELECT id FROM events WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[id]);
      if(!existing.rowCount)throw new AuthError(404,'Event not found');
      return (await client.query(`UPDATE events SET event_code=$2,name=$3,venue=$4,category=$5,starts_at=$6,ticket_price_paise=$7,updated_at=clock_timestamp() WHERE id=$1 RETURNING ${columns}`,[id,data.eventCode,data.name,data.venue,data.category,data.startsAt,data.ticketPricePaise])).rows[0];
    });
  } catch(error) {
    if(error&&typeof error==='object'&&'code' in error&&error.code==='23505'&&'constraint' in error&&error.constraint==='events_event_code_key')throw new AuthError(409,'Event code already exists');
    throw error;
  }
}
export async function createEvent(db: Database, body: unknown) {
  const data=metadata(body,true);
  const seats=capacity((body as Record<string,unknown>).totalSeats);
  const event=await insertEvent(db,[data.eventCode,data.name,data.venue,data.category,data.startsAt,data.ticketPricePaise,seats]);
  if(!event) throw new AuthError(409,'Event code already exists');
  return event;
}
