CREATE TABLE IF NOT EXISTS login_attempts (
  identity_key text PRIMARY KEY,
  attempts integer NOT NULL,
  window_started_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS login_attempts_window_idx ON login_attempts(window_started_at);
