import { createInterface } from 'node:readline/promises';
import { type Readable, Writable } from 'node:stream';

export class CredentialInputError extends Error {}

export async function readCredentials(input: Readable, output: Writable): Promise<{ email: string; password: string }> {
  let hidden = false;
  const terminalOutput = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) output.write(chunk, encoding);
      done();
    },
  });
  const controller = new AbortController();
  const terminal = createInterface({ input, output: terminalOutput, terminal: true, historySize: 0 });
  terminal.on('SIGINT', () => controller.abort());
  terminal.on('close', () => controller.abort());
  async function ask(prompt: string, secret = false): Promise<string> {
    output.write(prompt);
    hidden = secret;
    try {
      return await terminal.question('', { signal: controller.signal });
    } catch {
      throw new CredentialInputError('Administrator input cancelled');
    } finally {
      hidden = false;
      output.write('\n');
    }
  }
  try {
    const email = await ask('Email: ');
    const password = await ask('Password: ', true);
    const confirmation = await ask('Confirm password: ', true);
    if (password !== confirmation) throw new CredentialInputError('Passwords do not match');
    return { email, password };
  } finally {
    terminal.close();
    terminalOutput.destroy();
  }
}

