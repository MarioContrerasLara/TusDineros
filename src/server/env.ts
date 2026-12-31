// What the deployment gives the Worker. Locally these come from wrangler.jsonc; a deployment
// writes its own values with scripts/deploy-config.mjs.
export type Env = {
  DB: D1Database;
  APP_ENV: string;
  APP_VERSION: string;
  APP_COMMIT: string;
};