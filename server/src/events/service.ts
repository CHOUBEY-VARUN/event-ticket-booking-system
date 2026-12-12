import type {Database} from '../auth/users';
import {AuthError} from '../auth/errors';
import {metadata,capacity} from './validation';
import {insertEvent} from './persistence';
export async function createEvent(db: Database, body: unknown) {
  const data=metadata(body,true);
  const seats=capacity((body as Record<string,unknown>).totalSeats);
  const event=await insertEvent(db,[data.eventCode,data.name,data.venue,data.category,data.startsAt,data.ticketPricePaise,seats]);
  if(!event) throw new AuthError(409,'Event code already exists');
  return event;
}
