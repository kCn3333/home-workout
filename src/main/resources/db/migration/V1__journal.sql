CREATE TABLE journal (
    id INTEGER PRIMARY KEY CHECK(id = 1),
    revision INTEGER NOT NULL,
    document TEXT NOT NULL CHECK(json_valid(document))
);
INSERT INTO journal VALUES (1, 0, '{"plans":[],"active":null,"session":null,"custom":[]}');

CREATE TABLE history (
    id INTEGER PRIMARY KEY,
    kind TEXT NOT NULL CHECK(kind IN ('workout','measurement')),
    document TEXT NOT NULL CHECK(json_valid(document))
);
CREATE TABLE reminders (event TEXT PRIMARY KEY, sent INTEGER NOT NULL);
