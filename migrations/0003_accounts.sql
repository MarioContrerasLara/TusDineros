-- The brokers and banks of each user, and the accounts they have there.
-- What is marked as encrypted can only be read by the app: see src/server/encryption.ts.
CREATE TABLE institutions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users (id),
  -- One of the well-known ones, as it is called in src/domain/institutions.ts...
  listed TEXT,
  -- ...or the name of one that the user added. Encrypted.
  name TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((listed IS NULL) <> (name IS NULL)),
  -- For the references below.
  UNIQUE (user_id, id)
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  institution_id TEXT NOT NULL,
  -- See src/domain/accounts.ts. Not checked here, because SQLite cannot add a type to a check later.
  type TEXT NOT NULL,
  -- Encrypted. Without one, the account is called by its type.
  name TEXT,
  -- The last four characters of its number. Encrypted.
  last_four TEXT,
  -- The account that an investment account pays from. Only those have one, and all of them do.
  cash_account_id TEXT,
  closed_at TEXT,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CHECK ((type = 'investments') = (cash_account_id IS NOT NULL)),
  UNIQUE (user_id, institution_id, id),
  -- An account can only point to a bank of its own user, and to cash at that same bank.
  FOREIGN KEY (user_id, institution_id) REFERENCES institutions (user_id, id),
  FOREIGN KEY (user_id, institution_id, cash_account_id)
    REFERENCES accounts (user_id, institution_id, id)
);

-- One encrypted word. A deployment that cannot read it has the wrong key: see scripts/data-key.mjs.
CREATE TABLE encryption_check (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  word TEXT NOT NULL
);