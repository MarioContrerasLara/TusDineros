// Encrypts the texts that a user types, before they reach the database. See decision 0027.
//
// It imports nothing, because scripts/test-data.mjs and scripts/data-key.mjs also run it, without a
// build.

// Used by a copy on a developer's computer and by pull request tests. It is public, so nothing
// encrypted with it is secret, and a deployment refuses it. Exactly 32 letters.
export const localKey = btoa('local-copies-only-never-deployed');

// Where a text belongs, such as "accounts.name:3f2b...". It can only be decrypted there.
export type Place = `${string}.${string}:${string}`;

const method = 'AES-GCM';
// The number of the key. When a key is replaced (0.37), the texts of the old one keep the old number.
const keyNumber = '1';

const toBytes = (base64: string) => Uint8Array.from(atob(base64), (letter) => letter.charCodeAt(0));
const toText = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));

const settings = (iv: Uint8Array<ArrayBuffer>, place: Place) => ({
  name: method,
  iv,
  additionalData: new TextEncoder().encode(place),
});

// A key is 32 bytes written as base64. The message never says anything about the value it got.
export async function openKey(key: string | undefined): Promise<CryptoKey> {
  let bytes = new Uint8Array();
  try {
    bytes = toBytes(key ?? '');
  } catch {
    // Refused below, like any other key of the wrong length.
  }
  if (bytes.length !== 32) throw new Error('the encryption key is missing or is not 32 bytes');
  return crypto.subtle.importKey('raw', bytes, method, false, ['encrypt', 'decrypt']);
}

// The same text gives a different result every time, so equal names cannot be recognised.
export async function encrypt(key: CryptoKey, place: Place, text: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const data = await crypto.subtle.encrypt(
    settings(iv, place),
    key,
    new TextEncoder().encode(text),
  );
  return [keyNumber, toText(iv), toText(new Uint8Array(data))].join('.');
}

// Fails with another key, in another place, or when a single character was changed.
export async function decrypt(key: CryptoKey, place: Place, stored: string): Promise<string> {
  const [number, iv, data, ...rest] = stored.split('.');
  if (number !== keyNumber || !iv || !data || rest.length) {
    throw new Error('this is not an encrypted text');
  }
  const bytes = await crypto.subtle.decrypt(settings(toBytes(iv), place), key, toBytes(data));
  return new TextDecoder().decode(bytes);
}