CREATE TABLE rooms(code TEXT PRIMARY KEY,owner TEXT NOT NULL,track INTEGER NOT NULL,start INTEGER NOT NULL,expires INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE players(code TEXT NOT NULL,token TEXT NOT NULL,alias TEXT NOT NULL,crew INTEGER,skin INTEGER,tick INTEGER DEFAULT 0,state TEXT,finish REAL DEFAULT 0,seen INTEGER,PRIMARY KEY(code,token),UNIQUE(code,crew),UNIQUE(code,alias));
--> statement-breakpoint
CREATE TABLE records(track INTEGER NOT NULL,token TEXT NOT NULL,alias TEXT NOT NULL,crew INTEGER,finish REAL NOT NULL,PRIMARY KEY(track,token));
--> statement-breakpoint
CREATE INDEX podium ON records(track,finish);
--> statement-breakpoint
CREATE INDEX expiry ON rooms(expires);
