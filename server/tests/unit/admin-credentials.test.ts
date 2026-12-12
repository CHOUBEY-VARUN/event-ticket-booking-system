import { PassThrough, Writable } from 'node:stream';
import { describe, expect, it } from 'vitest';
import { readCredentials } from '../../src/admin/credentials';

function terminal(answers: string[]) {
  const input = new PassThrough();
  let transcript = '';
  let answer = 0;
  const output = new Writable({
    write(chunk, _encoding, done) {
      const text = chunk.toString();
      transcript += text;
      if (text.includes('Email:') || text.includes('Password:') || text.includes('Confirm password:')) {
        const value = answers[answer++];
        if (value !== undefined) queueMicrotask(() => input.write(value));
      }
      done();
    },
  });
  return { input, output, transcript: () => transcript };
}
describe('Interactive administrator credentials', () => {
  it('reads email and password without echoing either password entry', async () => {
    const term = terminal(['admin@example.com\n', 'Hidden-Fixture-Password!\n', 'Hidden-Fixture-Password!\n']);
    const credentials = await readCredentials(term.input, term.output);
    expect(credentials).toEqual({ email: 'admin@example.com', password: 'Hidden-Fixture-Password!' });
    expect(term.transcript()).toContain('Password:');
    expect(term.transcript()).not.toContain('Hidden-Fixture-Password!');
  });
  it('rejects mismatched confirmation without disclosing either value', async () => {
    const term = terminal(['admin@example.com\n', 'Hidden-First-Password!\n', 'Hidden-Other-Password!\n']);
    await expect(readCredentials(term.input, term.output)).rejects.toThrow('do not match');
    expect(term.transcript()).not.toContain('Hidden-First-Password!');
    expect(term.transcript()).not.toContain('Hidden-Other-Password!');
  });
  it('cancels safely when Ctrl+C is entered', async () => {
    const term = terminal(['\u0003']);
    await expect(readCredentials(term.input, term.output)).rejects.toThrow('cancelled');
  });
});

