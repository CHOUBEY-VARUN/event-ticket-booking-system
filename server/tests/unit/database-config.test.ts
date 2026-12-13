import { describe, expect, it } from 'vitest';
import { databaseUrl, localDatabaseUrl, productionDatabaseUrl } from '../../src/db/config';

const testUrl = 'postgresql://event_test:fixture-only@127.0.0.1:5434/event_booking_test';
describe('Database configuration safeguards', () => {
  it('requires an explicit connection string', () => {
    expect(() => databaseUrl('DATABASE_URL', {})).toThrow('DATABASE_URL is required');
  });
  it.each(['not-a-url', 'https://user:secret@localhost/db', 'postgresql://localhost/db',
    'postgresql://user:secret@localhost/', `${testUrl}?options=-csearch_path=other`, `${testUrl}#other`])(
    'rejects invalid or ambiguous connection configuration', (value) => {
      expect(() => databaseUrl('DATABASE_URL', { DATABASE_URL: value })).toThrow('must be a PostgreSQL URL');
      try { databaseUrl('DATABASE_URL', { DATABASE_URL: value }); } catch (error) {
        expect(String(error)).not.toContain(value);
      }
    },
  );
  it('allows the explicitly isolated local test target', () => {
    expect(localDatabaseUrl('test', { TEST_DATABASE_URL: testUrl })).toBe(testUrl);
  });
  it('accepts only production URLs with full TLS verification', () => {
    const value = 'postgresql://runtime:secret@ep.example.neon.tech/event_booking_prod?sslmode=verify-full';
    expect(productionDatabaseUrl('DATABASE_URL', { DATABASE_URL: value })).toBe(value);
  });
  it.each([
    'postgresql://runtime:secret@ep.example.neon.tech/event_booking_prod',
    'postgresql://runtime:secret@ep.example.neon.tech/event_booking_prod?sslmode=require',
    'postgresql://runtime:secret@ep.example.neon.tech/event_booking_prod?sslmode=verify-full&channel_binding=require',
  ])('rejects production URLs without exact certificate-verifying TLS', (value) => {
    expect(() => productionDatabaseUrl('DATABASE_URL', { DATABASE_URL: value })).toThrow('sslmode=verify-full');
    try { productionDatabaseUrl('DATABASE_URL', { DATABASE_URL: value }); } catch (error) {
      expect(String(error)).not.toContain('secret');
    }
  });
  it.each([
    testUrl.replace('127.0.0.1', 'production.example.com'),
    testUrl.replace('/event_booking_test', '/event_booking_dev'),
    testUrl.replace('event_test:', 'event_dev:'),
  ])('refuses an unsafe test target', (value) => {
    expect(() => localDatabaseUrl('test', { TEST_DATABASE_URL: value })).toThrow('must target the local');
  });
  it('refuses the development connection even with a localhost alias', () => {
    expect(() => localDatabaseUrl('test', {
      TEST_DATABASE_URL: testUrl,
      DATABASE_URL: testUrl.replace('127.0.0.1', 'localhost'),
    })).toThrow('must be different');
  });
});
