CREATE TABLE IF NOT EXISTS platform_records (
  namespace TEXT NOT NULL,
  id TEXT PRIMARY KEY NOT NULL,
  owner_id TEXT NOT NULL,
  payload TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS platform_records_owner_namespace ON platform_records(owner_id, namespace);
