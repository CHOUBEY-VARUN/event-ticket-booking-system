import { beforeEach, describe, expect, it } from 'vitest';
import { databaseFixture } from '../helpers/database';

const db = databaseFixture();
let userId: string;
let eventId: string;
beforeEach(async () => {
  userId = (await db().query("INSERT INTO users (email,password_hash) VALUES ('booker@example.com','hash') RETURNING id")).rows[0].id;
  eventId = (await db().query("INSERT INTO events (event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats) VALUES ('BOOKING-EVENT','Name','Venue','Category','2030-01-01T00:00:00Z',12345,10,10) RETURNING id")).rows[0].id;
});
async function insert(overrides: Record<string, unknown> = {}) {
  const values = { user_id: userId, event_id: eventId, quantity: 3, unit_price_paise: '12345', ...overrides };
  return db().query('INSERT INTO bookings (user_id,event_id,quantity,unit_price_paise) VALUES ($1,$2,$3,$4) RETURNING *',
    Object.values(values));
}
describe('Bookings persistence', () => {
  it('initializes the bookings table', async () => {
    expect((await db().query("SELECT to_regclass('public.bookings') AS name")).rows[0].name).toBe('bookings');
  });
  it('persists a valid booking with defaults and an accurate generated total', async () => {
    const { rows } = await insert();
    expect(rows[0]).toMatchObject({ user_id: userId, event_id: eventId, quantity: 3,
      unit_price_paise: '12345', total_price_paise: '37035', status: 'CONFIRMED', cancelled_at: null });
    expect(rows[0].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(rows[0].booked_at).toBeInstanceOf(Date);
  });
  it.each(['user_id', 'event_id'])('rejects nonexistent %s', async (column) => {
    await expect(insert({ [column]: '00000000-0000-0000-0000-000000000001' }))
      .rejects.toMatchObject({ code: '23503' });
  });
  it.each([0, -1])('rejects quantity %i', async (quantity) => {
    await expect(insert({ quantity })).rejects.toMatchObject({ code: '23514' });
  });
  it('rejects fractional quantity', async () => {
    await expect(insert({ quantity: '1.5' })).rejects.toMatchObject({ code: '22P02' });
  });
  it('rejects negative historical unit price', async () => {
    await expect(insert({ unit_price_paise: '-1' })).rejects.toMatchObject({ code: '23514' });
  });
  it('allows free tickets', async () => {
    expect((await insert({ unit_price_paise: '0' })).rows[0].total_price_paise).toBe('0');
  });
  it('calculates exact totals above Number.MAX_SAFE_INTEGER', async () => {
    const { rows } = await insert({ quantity: 2, unit_price_paise: '9007199254740993' });
    expect(rows[0].total_price_paise).toBe('18014398509481986');
  });
  it('rejects BIGINT multiplication overflow', async () => {
    await expect(insert({ quantity: 2, unit_price_paise: '9223372036854775807' }))
      .rejects.toMatchObject({ code: '22003' });
  });
  it('cannot assign the generated total manually', async () => {
    const { rows } = await insert();
    await expect(db().query('UPDATE bookings SET total_price_paise=1 WHERE id=$1', [rows[0].id]))
      .rejects.toMatchObject({ code: '428C9' });
  });
  it('preserves historical prices after the event price changes', async () => {
    const { rows } = await insert();
    await db().query('UPDATE events SET ticket_price_paise=$1, updated_at=NOW() WHERE id=$2', ['99999', eventId]);
    const booking = (await db().query('SELECT unit_price_paise,total_price_paise FROM bookings WHERE id=$1', [rows[0].id])).rows[0];
    expect(booking).toEqual({ unit_price_paise: '12345', total_price_paise: '37035' });
  });
  it.each([
    ['PENDING', null], ['CANCELLED', null], ['CONFIRMED', '2026-01-01T00:00:00Z'],
  ])('rejects inconsistent status/timestamp %s %s', async (status, cancelledAt) => {
    const { rows } = await insert();
    await expect(db().query('UPDATE bookings SET status=$1,cancelled_at=$2 WHERE id=$3', [status, cancelledAt, rows[0].id]))
      .rejects.toMatchObject({ code: '23514' });
  });
  it('persists a consistent cancellation', async () => {
    const { rows } = await insert();
    const result = await db().query("UPDATE bookings SET status='CANCELLED',cancelled_at=$1 WHERE id=$2 RETURNING status,cancelled_at",
      ['2026-01-01T00:00:00Z', rows[0].id]);
    expect(result.rows[0]).toEqual({ status: 'CANCELLED', cancelled_at: new Date('2026-01-01T00:00:00Z') });
  });
  it.each(['users', 'events'])('restricts deletion of referenced %s', async (table) => {
    await insert();
    await expect(db().query(`DELETE FROM ${table} WHERE id=$1`, [table === 'users' ? userId : eventId]))
      .rejects.toMatchObject({ code: '23503' });
  });
  it('allows multiple bookings for the same user and event', async () => {
    const first = (await insert()).rows[0];
    const second = (await insert()).rows[0];
    expect(second.id).not.toBe(first.id);
  });
  it.each(['user_id', 'event_id', 'quantity', 'unit_price_paise'])('requires %s', async (column) => {
    await expect(insert({ [column]: null })).rejects.toMatchObject({ code: '23502' });
  });
  it.each(['id', 'status', 'booked_at'])('requires defaulted column %s', async (column) => {
    const { rows } = await insert();
    await expect(db().query(`UPDATE bookings SET ${column}=NULL WHERE id=$1`, [rows[0].id]))
      .rejects.toMatchObject({ code: '23502' });
  });
});

