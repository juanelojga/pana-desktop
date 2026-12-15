"""One private SQLite database per Pana installation. No user-supplied account IDs."""

import json
import re

from pana_trick import Fail, Trick

trick = Trick(
    [
        """
    CREATE TABLE account (scope TEXT NOT NULL, library TEXT NOT NULL);
    INSERT INTO account VALUES(lower(hex(randomblob(16))), '[]');
    """,
        """
    ALTER TABLE account ADD COLUMN synced INTEGER;
    CREATE TABLE requests (
        id TEXT PRIMARY KEY, target TEXT NOT NULL, status TEXT NOT NULL,
        created INTEGER NOT NULL DEFAULT (unixepoch())
    );
    """,
        """
    ALTER TABLE account ADD COLUMN edition INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE rules (
        source TEXT NOT NULL, category TEXT NOT NULL, mode TEXT NOT NULL,
        PRIMARY KEY (source, category)
    );
    CREATE TABLE activity (
        id INTEGER PRIMARY KEY, source TEXT NOT NULL, event TEXT NOT NULL, category TEXT NOT NULL,
        mode TEXT NOT NULL, target TEXT, reply INTEGER NOT NULL DEFAULT 0,
        revoked INTEGER NOT NULL DEFAULT 0, read INTEGER NOT NULL DEFAULT 0,
        created INTEGER NOT NULL DEFAULT (unixepoch()), UNIQUE(source, event)
    );
    """,
        """
    ALTER TABLE activity ADD COLUMN resolved INTEGER NOT NULL DEFAULT 0;
    CREATE INDEX activity_source ON activity(source, category, resolved);
    """,
        """
    CREATE TABLE desks (
        id TEXT PRIMARY KEY, folded TEXT UNIQUE NOT NULL, body TEXT NOT NULL
    );
    CREATE TABLE receipts (
        operation TEXT PRIMARY KEY, signature TEXT NOT NULL, result TEXT NOT NULL,
        history TEXT, created INTEGER NOT NULL DEFAULT (unixepoch())
    );
    """,
        """
    ALTER TABLE account ADD COLUMN ref_sync INTEGER NOT NULL DEFAULT 0;
    CREATE TABLE refs (
        id TEXT PRIMARY KEY, fingerprint TEXT NOT NULL UNIQUE, kind TEXT NOT NULL, owner TEXT NOT NULL,
        locator TEXT, title TEXT, uploaded TEXT, excerpt TEXT,
        expires INTEGER NOT NULL, revision INTEGER NOT NULL
    );
    """,
        """
    CREATE TABLE drafts (
        id TEXT PRIMARY KEY, request TEXT UNIQUE NOT NULL, status TEXT NOT NULL,
        name TEXT, choices TEXT, signature TEXT,
        created INTEGER NOT NULL DEFAULT (unixepoch())
    );
    """,
        """
    CREATE TABLE channel_preview (
        singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
        request TEXT NOT NULL, status TEXT NOT NULL, target TEXT NOT NULL,
        items TEXT NOT NULL, expires INTEGER NOT NULL
    );
    """,
    ]
)


def require_owner():
    if trick.env.get("TRICK_CALLER_ROLE") != "owner":
        raise Fail("Only the owner can use this desktop.")


def account(db):
    return db.execute("SELECT scope FROM account").fetchone()[0]


def library(db):
    return json.loads(db.execute("SELECT library FROM account").fetchone()[0])


def parse(value, kind=list, limit=500):
    try:
        result = json.loads(value)
        if isinstance(result, kind) and len(result) <= limit:
            return result
    except (ValueError, RecursionError):
        pass
    raise Fail("Check the format and try again.")


def label(value, length=120):
    if (
        not isinstance(value, str)
        or not value.strip()
        or len(value) > length
        or re.search(r"[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]", value)
    ):
        raise Fail(f"Use a name between 1 and {length} characters.")
    return value.strip()


def identifier(value):
    if not isinstance(value, str) or not re.fullmatch(
        r"[a-zA-Z0-9][a-zA-Z0-9._-]{0,159}", value
    ):
        raise Fail("Invalid reference.")
    return value


def replace_library(db, items):
    entries, seen = [], set()
    for item in parse(items):
        if not isinstance(item, dict):
            raise Fail("Provide a list of installed tricks.")
        key = identifier(item.get("id"))
        if key in seen:
            raise Fail("Each trick should appear only once.")
        seen.add(key)
        icon = str(item.get("icon", "")).removeprefix("hugeicons:")
        entries.append(
            {
                "id": key,
                "name": label(item.get("name")),
                "icon": icon if re.fullmatch(r"[a-z0-9-]{1,64}", icon) else "grid-view",
            }
        )
    db.execute(
        "UPDATE account SET library = ?, synced = max(unixepoch(), coalesce(synced, 0) + 1)",
        (json.dumps(entries),),
    )
    db.execute(
        """UPDATE requests SET status = 'unavailable'
                  WHERE instr(target, ':') = 0 AND target NOT IN (SELECT json_extract(value, '$.id') FROM json_each(?))
                  AND status = 'pending'""",
        (json.dumps(entries),),
    )
    return {"tricks": len(entries)}


def target_for(db, key):
    for app in library(db):
        if app["id"] == key:
            return app
    raise Fail("This trick is unavailable. Refresh your library.")


def requests(db):
    return dict(
        db.execute(
            "SELECT id, status FROM requests WHERE created >= unixepoch() - 3600"
        )
    )
