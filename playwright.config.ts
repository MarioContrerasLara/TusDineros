import process from 'node:process';
import { defineConfig } from '@playwright/test';

// Without E2E_BASE_URL the tests start a temporary copy of the app. With it, they use a deployment.
const deployed = process.env.E2E_BASE_URL;
const { ACCESS_CLIENT_ID: id, ACCESS_CLIENT_SECRET: secret } = process.env;
// Copies of the repository that run these tests at the same time each need their own port.
const port = process.env.E2E_PORT || '8787';
const local = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: 'e2e',
  forbidOnly: Boolean(process.env.CI),
  retries: deployed ? 1 : 0,
  reporter: 'list',
  use: {
    baseURL: deployed ?? local,
    // Cloudflare Access lets a test in with these two headers, sent on every request.
    extraHTTPHeaders:
      id && secret ? { 'CF-Access-Client-Id': id, 'CF-Access-Client-Secret': secret } : undefined,
    screenshot: 'only-on-failure',
    // A trace records request headers, which on a deployment include the test token.
    trace: deployed ? 'off' : 'retain-on-failure',
  },
  webServer: deployed
    ? undefined
    : {
        command: `scripts/temporary-copy.sh ${port}`,
        url: `${local}/api/health`,
        timeout: 120_000,
      },
});