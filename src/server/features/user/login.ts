import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Env } from '../../env';

// One key set per team, so that Cloudflare's keys are fetched once and then reused.
const keySets = new Map<string, ReturnType<typeof createRemoteJWKSet>>();

const certificates = (team: string) => new URL(`${team}/cdn-cgi/access/certs`);

function keysOf(team: string) {
  let keys = keySets.get(team);
  if (!keys) {
    keys = createRemoteJWKSet(certificates(team));
    keySets.set(team, keys);
  }
  return keys;
}

// The login of whoever sent the request, or null when it cannot be proven.
export async function loginOf(request: Request, env: Env): Promise<string | null> {
  // Pretend users. Only a copy on a developer's computer, or in pull request tests, has this value.
  if (env.APP_ENV === 'local') {
    const second = request.headers.get('X-Pretend-User') === 'b';
    return second ? 'pretend-b@example.com' : 'pretend-a@example.com';
  }

  const token = request.headers.get('Cf-Access-Jwt-Assertion');
  if (!token || !env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return null;
  try {
    const { payload } = await jwtVerify(token, keysOf(env.ACCESS_TEAM_DOMAIN), {
      issuer: env.ACCESS_TEAM_DOMAIN,
      audience: env.ACCESS_AUD,
      algorithms: ['RS256'],
      requiredClaims: ['exp'],
    });
    const { email, common_name: tokenId } = payload;
    if (typeof email === 'string' && email) return email.trim().toLowerCase();
    // A test token has no address, only its own ID. It is a user in DEV and UAT alone.
    const testing = env.APP_ENV === 'dev' || env.APP_ENV === 'uat';
    return testing && typeof tokenId === 'string' && tokenId ? tokenId.toLowerCase() : null;
  } catch {
    return null;
  }
}

// Whether the app has what it needs to check a login. It does not prove that a person gets in.
export async function loginSettingsWork(env: Env): Promise<boolean> {
  if (env.APP_ENV === 'local') return true;
  if (!env.ACCESS_TEAM_DOMAIN || !env.ACCESS_AUD) return false;
  try {
    const response = await fetch(certificates(env.ACCESS_TEAM_DOMAIN));
    if (!response.ok) return false;
    const { keys } = (await response.json()) as { keys?: unknown };
    return Array.isArray(keys) && keys.length > 0;
  } catch {
    return false;
  }
}