import type {Database} from '../auth/users';
export const columns = `id,event_code AS "eventCode",name,venue,category,starts_at AS "startsAt",ticket_price_paise AS "ticketPricePaise",total_seats AS "totalSeats",available_seats AS "availableSeats"`;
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
