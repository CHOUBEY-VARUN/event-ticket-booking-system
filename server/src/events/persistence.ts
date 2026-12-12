import type {Database} from '../auth/users';
export const columns = `id,event_code AS "eventCode",name,venue,category,starts_at AS "startsAt",ticket_price_paise AS "ticketPricePaise",total_seats AS "totalSeats",available_seats AS "availableSeats"`;
export async function upcoming(db: Database) {
  return (await db.query(`SELECT ${columns} FROM events WHERE deleted_at IS NULL AND starts_at > statement_timestamp() ORDER BY starts_at,id`)).rows;
}
export async function insertEvent(db: Database, values: unknown[]) {
  return (await db.query(`INSERT INTO events(event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats) VALUES($1,$2,$3,$4,$5,$6,$7,$7) ON CONFLICT(event_code) DO NOTHING RETURNING ${columns}`,values)).rows[0];
}
