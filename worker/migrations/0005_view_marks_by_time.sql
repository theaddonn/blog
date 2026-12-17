-- A reader counts again 12 hours after their last counted view, not once a calendar day, so a mark
-- now holds when that view was. The old marks only covered their own day: dropping them lets today's
-- readers be counted once more, nothing else.
DROP TABLE post_view_marks;
CREATE TABLE post_view_marks (
  reader TEXT PRIMARY KEY,
  seen_at INTEGER NOT NULL
);
CREATE INDEX post_view_marks_seen ON post_view_marks(seen_at);
