import { randomBytes } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { dataKey } from './data-key';
import { decrypt, encrypt, localKey, openKey } from './encryption';
import type { Env } from './env';

const newKey = () => randomBytes(32).toString('base64');
let key: CryptoKey;
beforeAll(async () => (key = await openKey(newKey())));

describe('an encrypted text', () => {
  it.each(['Holidays', 'Jubilación de la tía Ñ', `it's "mine" <b>`, '🏖️ 2027', 'x'.repeat(60)])(
    'can be read again: %s',
    async (text) => {
      const stored = await encrypt(key, 'accounts.name:1', text);

      expect(stored).toMatch(/^1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/);
      expect(stored).not.toContain(text);
      expect(await decrypt(key, 'accounts.name:1', stored)).toBe(text);
    },
  );

  it('is different every time', async () => {
    const twice = [1, 2].map(() => encrypt(key, 'accounts.name:1', 'Holidays'));
    const [first, second] = await Promise.all(twice);

    expect(first).not.toBe(second);
  });

  it('cannot be read with another key', async () => {
    const stored = await encrypt(key, 'accounts.name:1', 'Holidays');

    await expect(decrypt(await openKey(newKey()), 'accounts.name:1', stored)).rejects.toThrow();
  });

  it.each(['accounts.name:2', 'accounts.last_four:1'] as const)(
    'cannot be read after moving it to %s',
    async (place) => {
      const stored = await encrypt(key, 'accounts.name:1', 'Holidays');

      await expect(decrypt(key, place, stored)).rejects.toThrow();
    },
  );

  it('cannot be read after a change', async () => {
    const stored = await encrypt(key, 'accounts.name:1', 'Holidays');
    const at = stored.lastIndexOf('.') + 1;
    const changed = stored.slice(0, at) + (stored[at] === 'A' ? 'B' : 'A') + stored.slice(at + 1);

    await expect(decrypt(key, 'accounts.name:1', changed)).rejects.toThrow();
  });

  it.each(['Holidays', '', '2.AAAA.AAAA', '1.AAAA'])(
    'is not mistaken for something else: "%s"',
    async (text) => {
      await expect(decrypt(key, 'accounts.name:1', text)).rejects.toThrow('not an encrypted text');
    },
  );
});

describe('the key', () => {
  const environment = (APP_ENV: string, DATA_KEY?: string) => ({ APP_ENV, DATA_KEY }) as Env;

  it.each([undefined, '', 'short', '%%%', randomBytes(16).toString('base64')])(
    'must be 32 bytes, and the error does not show it: %s',
    async (wrong) => {
      const message = 'the encryption key is missing or is not 32 bytes';

      await expect(openKey(wrong)).rejects.toThrow(message);
      await expect(dataKey(environment('prod', wrong))).rejects.toThrow(message);
    },
  );

  it('is the public one in a local copy only', async () => {
    const local = await dataKey(environment('local'));
    const stored = await encrypt(local, 'accounts.name:1', 'Holidays');

    expect(await decrypt(await openKey(localKey), 'accounts.name:1', stored)).toBe('Holidays');
    for (const name of ['dev', 'uat', 'prod']) {
      expect(() => dataKey(environment(name, localKey))).toThrow('public key');
    }
  });
});