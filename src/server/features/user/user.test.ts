import { exportJWK, generateKeyPair, SignJWT } from 'jose';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Env } from '../../env';
import app from '../../index';
import { testDatabase } from '../../test-database';

const team = 'https://example-team.cloudflareaccess.com';
const audience = 'audience-of-this-environment';

type Pair = Awaited<ReturnType<typeof generateKeyPair>>;
let cloudflare: Pair;
let stranger: Pair;

beforeAll(async () => {
  cloudflare = await generateKeyPair('RS256');
  stranger = await generateKeyPair('RS256');
  const key = { ...(await exportJWK(cloudflare.publicKey)), kid: 'one', alg: 'RS256' };
  // Stands in for the address where Cloudflare publishes its keys.
  vi.stubGlobal('fetch', async () => Response.json({ keys: [key] }));
});
afterAll(() => vi.unstubAllGlobals());

let database: ReturnType<typeof testDatabase>;
beforeEach(() => (database = testDatabase()));

function environment(name: string): Env {
  return {
    DB: database.d1,
    APP_ENV: name,
    APP_VERSION: 'v1.2.3',
    APP_COMMIT: 'abc1234',
    ACCESS_TEAM_DOMAIN: team,
    ACCESS_AUD: audience,
  };
}

type Changes = { key?: Pair; issuer?: string; audience?: string; expires?: string | null };

function token(claims: Record<string, unknown>, changes: Changes = {}) {
  const jwt = new SignJWT(claims)
    .setProtectedHeader({ alg: 'RS256', kid: 'one' })
    .setIssuer(changes.issuer ?? team)
    .setAudience(changes.audience ?? audience)
    .setIssuedAt();
  if (changes.expires !== null) jwt.setExpirationTime(changes.expires ?? '1h');
  return jwt.sign((changes.key ?? cloudflare).privateKey);
}

const person = { email: 'Person@Example.com' };
const testToken = { common_name: 'invented.access', sub: '' };

const ask = (env: Env, headers: Record<string, string> = {}) =>
  app.request('/api/me', { headers }, env);
const askWith = async (env: Env, jwt: string) => ask(env, { 'Cf-Access-Jwt-Assertion': jwt });
const records = () => database.sqlite.prepare('SELECT count(*) AS n FROM users').get()?.n;

describe('who is calling', () => {
  it('knows an invited person by their address, in lowercase', async () => {
    const response = await askWith(environment('prod'), await token(person));

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(await response.json()).toMatchObject({
      login: 'person@example.com',
      baseCurrency: 'EUR',
    });
  });

  it.each([
    ['has expired', { expires: '-1m' }],
    ['never expires', { expires: null }],
    ['was made for another environment', { audience: 'audience-of-another' }],
    ['was made by another team', { issuer: 'https://other.cloudflareaccess.com' }],
    ['was not signed by Cloudflare', 'stranger'],
  ] as const)('refuses a token that %s', async (_, changes) => {
    const jwt = await token(person, changes === 'stranger' ? { key: stranger } : changes);

    const response = await askWith(environment('prod'), jwt);

    expect(response.status).toBe(401);
    expect(records()).toBe(0);
  });

  it('refuses a token that was altered', async () => {
    const [header, , signature] = (await token(person)).split('.');
    const other = (await token({ email: 'someone.else@example.com' })).split('.')[1];

    const response = await askWith(environment('prod'), `${header}.${other}.${signature}`);

    expect(response.status).toBe(401);
  });

  it('refuses a request without a token, whatever its headers claim', async () => {
    const response = await ask(environment('prod'), {
      'Cf-Access-Authenticated-User-Email': 'person@example.com',
    });

    expect(response.status).toBe(401);
  });

  it.each(['ACCESS_TEAM_DOMAIN', 'ACCESS_AUD'] as const)(
    'refuses everyone without %s',
    async (n) => {
      const response = await askWith({ ...environment('prod'), [n]: '' }, await token(person));

      expect(response.status).toBe(401);
    },
  );

  it.each(['dev', 'uat'])('takes a test token as a user in %s', async (name) => {
    const response = await askWith(environment(name), await token(testToken));

    expect(await response.json()).toMatchObject({ login: 'invented.access' });
  });

  it('never takes a test token as a user in PROD', async () => {
    const response = await askWith(environment('prod'), await token(testToken));

    expect(response.status).toBe(401);
    expect(records()).toBe(0);
  });

  it.each(['dev', 'uat', 'prod'])('has no pretend users in %s', async (name) => {
    const response = await ask(environment(name), { 'X-Pretend-User': 'b' });

    expect(response.status).toBe(401);
  });

  it.each(['/api/health', '/api/me', '/api/unknown', '/api/smoke/more'])(
    'asks for a user at %s',
    async (path) => {
      const response = await app.request(path, {}, environment('uat'));

      expect(response.status).toBe(401);
    },
  );
});

describe('user records', () => {
  const id = async (env: Env, headers: Record<string, string> = {}) =>
    ((await (await ask(env, headers)).json()) as { id: string }).id;

  it('creates one record at the first login, and reuses it', async () => {
    const env = environment('local');

    const [first, second] = await Promise.all([id(env), id(env)]);

    expect(first).toBe(second);
    expect(await id(env)).toBe(first);
    expect(records()).toBe(1);
  });

  it('gives each person only their own record', async () => {
    const env = environment('local');

    const a = await (await ask(env)).json();
    const b = await (await ask(env, { 'X-Pretend-User': 'b' })).json();

    expect(a).toMatchObject({ login: 'pretend-a@example.com' });
    expect(b).toMatchObject({ login: 'pretend-b@example.com' });
    expect((a as { id: string }).id).not.toBe((b as { id: string }).id);
  });

  it('keeps the record when the address is changed as the guide says', async () => {
    const env = environment('local');
    const before = await id(env);

    database.sqlite.exec(
      "UPDATE users SET login = 'pretend-b@example.com' WHERE login = 'pretend-a@example.com'",
    );

    expect(await id(env, { 'X-Pretend-User': 'b' })).toBe(before);
  });

  it('refuses an address that is not lowercase', () => {
    const insert = () =>
      database.sqlite.exec("INSERT INTO users (id, login) VALUES ('x', 'Person@example.com')");

    expect(insert).toThrow();
  });
});