-- How many times each post has been read: one for each reader a day.
CREATE TABLE post_views (
  post TEXT PRIMARY KEY,
  views INTEGER NOT NULL DEFAULT 0
);

-- Who has been counted today, so a reload isn't a second view. The reader is a salted hash of the
-- day, the post and the IP: it says nothing about another day or another post. Rows from earlier
-- days are deleted as new ones come in.
CREATE TABLE post_view_marks (
  reader TEXT PRIMARY KEY,
  day INTEGER NOT NULL
);
CREATE INDEX post_view_marks_day ON post_view_marks(day);
