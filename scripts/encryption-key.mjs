// The encryption key for the scripts that run during a deployment. See decision 0027.
import process from 'node:process';
import { localKey, openKey } from '../src/server/encryption.ts';
import { stop } from './database.mjs';

// From the variable DATA_KEY, or the public one for a local copy. Never print it.
export async function keyFor(environment) {
  if (environment === 'local') return openKey(localKey);
  if (process.env.DATA_KEY === localKey) stop('DATA_KEY is the public key of local copies');
  try {
    return await openKey(process.env.DATA_KEY);
  } catch {
    return stop(
      'this environment has no valid DATA_KEY. Run scripts/create-data-keys.sh (docs/deploy.md).',
    );
  }
}