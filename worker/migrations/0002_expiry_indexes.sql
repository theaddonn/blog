-- Expired rows are cleaned up by expiry time; without these, each cleanup scans the whole table.
CREATE INDEX pending_expiry ON pending(expires_at);
CREATE INDEX sessions_expiry ON sessions(expires_at);
