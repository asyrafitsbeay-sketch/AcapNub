CREATE TABLE players (
  id TEXT PRIMARY KEY,
  nickname TEXT NOT NULL,
  avatar TEXT NOT NULL,
  updated INTEGER NOT NULL
);
--> statement-breakpoint
CREATE TABLE battles (
  player TEXT NOT NULL REFERENCES players(id),
  match_id TEXT NOT NULL,
  boss TEXT NOT NULL,
  score INTEGER NOT NULL,
  won INTEGER NOT NULL,
  coop INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  wrong INTEGER NOT NULL,
  combo INTEGER NOT NULL,
  elapsed INTEGER NOT NULL,
  ended INTEGER NOT NULL,
  PRIMARY KEY(player,match_id)
);
--> statement-breakpoint
CREATE INDEX battles_records ON battles(player,boss,score);
--> statement-breakpoint
CREATE TABLE members (
  seq INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL,
  peer TEXT NOT NULL,
  player TEXT NOT NULL,
  body TEXT NOT NULL,
  joined INTEGER NOT NULL,
  seen INTEGER NOT NULL,
  UNIQUE(code,peer)
);
--> statement-breakpoint
CREATE INDEX members_seen ON members(seen);
