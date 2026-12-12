import type { Readable, Writable } from 'node:stream';

export async function readCredentials(_input: Readable, _output: Writable): Promise<{ email: string; password: string }> {
  throw new Error('Interactive credentials are not implemented');
}

