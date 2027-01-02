// What the deployment gives the Worker. Locally these come from wrangler.jsonc; a deployment
// writes its own values with scripts/deploy-config.mjs.
export type Env = {
  DB: D1Database;
  APP_ENV: string;
  APP_VERSION: string;
  APP_COMMIT: string;
  // What is needed to check a login: the Zero Trust team, and this environment's Access application.
  ACCESS_TEAM_DOMAIN: string;
  ACCESS_AUD: string;
  // Encrypts what the user types: see encryption.ts. A local copy has none and uses a public one.
  DATA_KEY?: string;
};