import type {Database} from '../auth/users';
import {AuthError} from '../auth/errors';
import {metadata,capacity,identifier} from './validation';
import {insertEvent,lockActiveEvent,hasConfirmedBookings,markDeleted,updateMetadata} from './persistence';
import {eventTransaction} from './transaction';
export async function deleteEvent(db: Database, rawId: unknown) {
  const id=identifier(rawId);
  await eventTransaction(db,async client=>{
    if(!await lockActiveEvent(client,id))throw new AuthError(404,'Event not found');
    if(await hasConfirmedBookings(client,id))throw new AuthError(409,'Event has confirmed bookings');
    await markDeleted(client,id);
  });
}
export async function updateEvent(db: Database, rawId: unknown, body: unknown) {
  const id=identifier(rawId),data=metadata(body);
  try {
    return await eventTransaction(db,async client=>{
      if(!await lockActiveEvent(client,id))throw new AuthError(404,'Event not found');
      return updateMetadata(client,id,data);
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
