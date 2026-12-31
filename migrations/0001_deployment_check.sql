-- Proves that migrations reach the database of each environment. Holds no user data.
CREATE TABLE deployment_check (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO deployment_check (id) VALUES (1);