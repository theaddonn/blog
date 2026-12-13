-- Comments start with their author's upvote, like Reddit. Give the comments from before that theirs.
INSERT OR IGNORE INTO comment_votes (comment_id, user_id, value)
  SELECT id, user_id, 1 FROM comments WHERE status IN ('visible', 'held');
UPDATE comments SET
  up = (SELECT COUNT(*) FROM comment_votes WHERE comment_id = comments.id AND value = 1),
  down = (SELECT COUNT(*) FROM comment_votes WHERE comment_id = comments.id AND value = -1);
