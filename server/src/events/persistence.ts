import type {Database} from '../auth/users';
import type {metadata} from './validation';
export async function lockActiveEvent(db: Database,id: string): Promise<boolean> {
  return Boolean((await db.query('SELECT id FROM events WHERE id=$1 AND deleted_at IS NULL FOR UPDATE',[id])).rowCount);
}
export async function hasConfirmedBookings(db: Database,id: string): Promise<boolean> {
  return Boolean((await db.query("SELECT 1 FROM bookings WHERE event_id=$1 AND status='CONFIRMED' LIMIT 1",[id])).rowCount);
}
export async function markDeleted(db: Database,id: string): Promise<void> {
  await db.query('UPDATE events SET deleted_at=clock_timestamp(),updated_at=clock_timestamp() WHERE id=$1',[id]);
}
export async function updateMetadata(db: Database,id: string,data: ReturnType<typeof metadata>) {
  return (await db.query(`UPDATE events SET event_code=$2,name=$3,venue=$4,category=$5,starts_at=$6,ticket_price_paise=$7,updated_at=clock_timestamp() WHERE id=$1 RETURNING ${columns}`,[id,data.eventCode,data.name,data.venue,data.category,data.startsAt,data.ticketPricePaise])).rows[0];
}
export const columns = `id,event_code AS "eventCode",name,venue,category,starts_at AS "startsAt",ticket_price_paise AS "ticketPricePaise",total_seats AS "totalSeats",available_seats AS "availableSeats"`;
export async function managedEvents(db: Database) {
  return (await db.query(`SELECT ${columns} FROM events WHERE deleted_at IS NULL ORDER BY starts_at,id`)).rows;
}
export async function upcoming(db: Database, filters: Record<string,string> = {}) {
  const predicates=['deleted_at IS NULL','starts_at > statement_timestamp()'];
  const values:string[]=[];
  const expressions: Record<string,string>={name:'name ILIKE',venue:'venue ILIKE',category:'category ILIKE',from:'starts_at >=',to:'starts_at <=',minPricePaise:'ticket_price_paise >=',maxPricePaise:'ticket_price_paise <='};
  for(const key of Object.keys(expressions)){
    const value=filters[key];if(value===undefined)continue;
    const literal=['name','venue','category'].includes(key);
    values.push(literal?`%${value.replace(/[\\%_]/g,'\\$&')}%`:value);
    predicates.push(`${expressions[key]} $${values.length}${literal?" ESCAPE E'\\\\'":''}`);
  }
  return (await db.query(`SELECT ${columns} FROM events WHERE ${predicates.join(' AND ')} ORDER BY starts_at,id`,values)).rows;
}
export async function insertEvent(db: Database, values: unknown[]) {
  return (await db.query(`INSERT INTO events(event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats) VALUES($1,$2,$3,$4,$5,$6,$7,$7) ON CONFLICT(event_code) DO NOTHING RETURNING ${columns}`,values)).rows[0];
}
