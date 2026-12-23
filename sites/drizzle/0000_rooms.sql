CREATE TABLE rooms(code TEXT PRIMARY KEY, rev INTEGER NOT NULL, expiry INTEGER NOT NULL, data TEXT NOT NULL);
--> statement-breakpoint
CREATE INDEX rooms_expiry ON rooms(expiry);
--> statement-breakpoint
CREATE TABLE actions(id INTEGER PRIMARY KEY AUTOINCREMENT, code TEXT NOT NULL REFERENCES rooms(code) ON DELETE CASCADE, session TEXT NOT NULL, serial INTEGER NOT NULL, sent INTEGER NOT NULL, payload TEXT NOT NULL, UNIQUE(code,session,serial));
--> statement-breakpoint
CREATE INDEX actions_room ON actions(code,id);
