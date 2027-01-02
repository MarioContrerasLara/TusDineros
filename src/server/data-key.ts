import { localKey, openKey } from './encryption';
import type { Env } from './env';

// Opened once and then reused, because it is the same for every request.
let opened: { key: string; promise: Promise<CryptoKey> } | undefined;

export function dataKey(env: Env): Promise<CryptoKey> {
  const key = env.APP_ENV === 'local' ? localKey : (env.DATA_KEY ?? '');
  if (env.APP_ENV !== 'local' && key === localKey) {
    throw new Error('this deployment has the public key of local copies');
  }
  if (opened?.key !== key) opened = { key, promise: openKey(key) };
  return opened.promise;
}