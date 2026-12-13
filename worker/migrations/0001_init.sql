-- People who have signed in, with GitHub or Discord.
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  avatar TEXT,
  github_id INTEGER UNIQUE,
  github_login TEXT,
  discord_id TEXT UNIQUE,
  -- 'user', 'trusted' (comments show without approval), 'admin' or 'banned'.
  role TEXT NOT NULL DEFAULT 'user',
  created_at INTEGER NOT NULL
);

-- The id is a SHA-256 of the cookie, so a leaked table can't be used to sign in.
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at INTEGER NOT NULL
);
CREATE INDEX sessions_user ON sessions(user_id);

-- Short-lived values between two requests: the OAuth state.
CREATE TABLE pending (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE comments (
  id TEXT PRIMARY KEY,
  post TEXT NOT NULL,
  parent_id TEXT REFERENCES comments(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  -- 'visible', 'held' (waiting for approval), 'deleted' (by its author) or 'removed' (by a moderator).
  status TEXT NOT NULL DEFAULT 'visible',
  up INTEGER NOT NULL DEFAULT 0,
  down INTEGER NOT NULL DEFAULT 0,
  reports INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  edited_at INTEGER
);
CREATE INDEX comments_post ON comments(post, created_at);
CREATE INDEX comments_user ON comments(user_id, created_at);

CREATE TABLE comment_votes (
  comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  PRIMARY KEY (comment_id, user_id)
);

CREATE TABLE comment_reports (
  comment_id TEXT NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  PRIMARY KEY (comment_id, user_id)
);

-- Thumbs on a post. The voter is 'u:<user id>' when signed in, or 'a:<salted hash of the IP>'.
CREATE TABLE post_votes (
  post TEXT NOT NULL,
  voter TEXT NOT NULL,
  value INTEGER NOT NULL CHECK (value IN (-1, 1)),
  created_at INTEGER NOT NULL,
  PRIMARY KEY (post, voter)
);
