import type {Database} from '../auth/users';
import {metadata,capacity} from './validation';
import {insertEvent} from './persistence';
export async function createEvent(db: Database, body: unknown) {
  const data=metadata(body,true);
  const seats=capacity((body as Record<string,unknown>).totalSeats);
  return insertEvent(db,[data.eventCode,data.name,data.venue,data.category,data.startsAt,data.ticketPricePaise,seats]);
}
