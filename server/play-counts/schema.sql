-- The table of the play counts (T-401): one row for each match, with the six fields of src/config/playCounts.js and
-- nothing else. No time, no address, no id: a row cannot be traced to a player.
CREATE TABLE IF NOT EXISTS counts (
  level,                     -- 1, 2, 3… or 'duel', 'daily', 'friend'
  result   TEXT NOT NULL,    -- 'win', 'loss', 'quit'
  seconds  INTEGER NOT NULL,
  hero     TEXT NOT NULL,
  version  TEXT NOT NULL,    -- the game version and the rules of its levels, '1.0.0 r4'
  platform TEXT NOT NULL     -- 'app', 'web'
);
