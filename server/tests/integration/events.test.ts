import { describe, expect, it } from 'vitest';
import { databaseFixture } from '../helpers/database';

const db = databaseFixture();
const valid = {
  event_code: 'EVT-001', name: 'A concert', venue: 'Hall', category: 'Anything new',
  starts_at: '2000-01-01T12:00:00Z', ticket_price_paise: '9007199254740993', total_seats: 10, available_seats: 10,
};
async function insert(overrides: Record<string, unknown> = {}) {
  const values = { ...valid, ...overrides };
  return db().query('INSERT INTO events (event_code,name,venue,category,starts_at,ticket_price_paise,total_seats,available_seats) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
    Object.values(values));
}
describe('Events persistence', () => {
  it('initializes the events table', async () => {
    const result = await db().query("SELECT to_regclass('public.events') AS name");
    expect(result.rows[0].name).toBe('events');
  });
  it('persists a valid event, flexible category, past date and exact BIGINT price', async () => {
    const { rows } = await insert();
    expect(rows[0]).toMatchObject({ ...valid, starts_at: new Date(valid.starts_at), deleted_at: null });
    expect(rows[0].id).toMatch(/^[0-9a-f-]{36}$/);
    expect(rows[0].created_at).toBeInstanceOf(Date);
    expect(rows[0].updated_at).toBeInstanceOf(Date);
    expect(BigInt(rows[0].ticket_price_paise)).toBe(9007199254740993n);
  });
  it('rejects duplicate event code on insertion', async () => {
    await insert();
    await expect(insert()).rejects.toMatchObject({ code: '23505' });
  });
  it('rejects duplicate event code on update', async () => {
    await insert();
    const { rows } = await insert({ event_code: 'EVT-002' });
    await expect(db().query('UPDATE events SET event_code=$1 WHERE id=$2', [valid.event_code, rows[0].id]))
      .rejects.toMatchObject({ code: '23505' });
  });
  it.each(['evt-001', ' EVT-001 '])('rejects non-normalized event codes %j', async (event_code) => {
    await expect(insert({ event_code })).rejects.toMatchObject({ code: '23514' });
  });
  it.each(['event_code', 'name', 'venue', 'category'])('rejects blank %s', async (column) => {
    await expect(insert({ [column]: ' \t\n' })).rejects.toMatchObject({ code: '23514' });
  });
  it.each([
    { ticket_price_paise: '-1' }, { total_seats: -1, available_seats: 0 },
    { available_seats: -1 }, { total_seats: 1, available_seats: 2 },
  ])('rejects invalid price or inventory %j', async (values) => {
    await expect(insert(values)).rejects.toMatchObject({ code: '23514' });
  });
  it('allows zero price and zero inventory', async () => {
    const { rows } = await insert({ ticket_price_paise: '0', total_seats: 0, available_seats: 0 });
    expect(rows[0].ticket_price_paise).toBe('0');
  });
  it.each(Object.keys(valid))('requires %s', async (column) => {
    await expect(insert({ [column]: null })).rejects.toMatchObject({ code: '23502' });
  });
  it.each(['id', 'created_at', 'updated_at'])('requires defaulted column %s', async (column) => {
    const { rows } = await insert();
    await expect(db().query(`UPDATE events SET ${column}=NULL WHERE id=$1`, [rows[0].id]))
      .rejects.toMatchObject({ code: '23502' });
  });
  it('persists soft deletion timestamps and retains event code uniqueness', async () => {
    const { rows } = await insert();
    const deleted = await db().query('UPDATE events SET deleted_at=$1 WHERE id=$2 RETURNING deleted_at',
      ['2026-01-01T00:00:00Z', rows[0].id]);
    expect(deleted.rows[0].deleted_at).toEqual(new Date('2026-01-01T00:00:00Z'));
    await expect(insert()).rejects.toMatchObject({ code: '23505' });
  });
});

