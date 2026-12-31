-- Who has logged in. Data points to id, never to the login, so an address can change.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  -- An email address, or for a test user the ID of its token. Always lowercase.
  login TEXT NOT NULL UNIQUE CHECK (login = lower(login)),
  base_currency TEXT NOT NULL DEFAULT 'EUR',
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);