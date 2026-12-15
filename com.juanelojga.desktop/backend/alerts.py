"""Only producers inside this package can create activity. No chat or refresh ingestion."""

from pana_trick import Fail
from store import library, parse, target_for

CATEGORIES = {"desktop": ("library",), "app": ("listing", "cards")}


def set_rule(db, source, category, mode):
    if source.startswith("app:"):
        target_for(db, source[4:])
        kind = "app"
    elif source == "desktop":
        kind = "desktop"
    else:
        raise Fail("Unavailable source.")
    if category not in CATEGORIES[kind] or mode not in ("priority", "inbox", "off"):
        raise Fail("This setting is unavailable.")
    db.execute(
        """INSERT INTO rules VALUES (?, ?, ?)
                  ON CONFLICT(source, category) DO UPDATE SET mode = excluded.mode""",
        (source, category, mode),
    )
    return {"mode": mode}


def publish(db, source, category, event, *, target=None, reply=False):
    if category in ("listing", "library"):
        db.execute(
            """UPDATE activity SET resolved = 1
                      WHERE source = ? AND category = ? AND resolved = 0 AND event != ?""",
            (source, category, event),
        )
    mode = db.execute(
        "SELECT mode FROM rules WHERE source = ? AND category = ?", (source, category)
    ).fetchone()
    # Remember muted IDs too. Replays after an opt-in cannot resurrect old events.
    db.execute(
        """INSERT OR IGNORE INTO activity(source, category, event, mode, target, reply)
                  VALUES (?, ?, ?, ?, ?, ?)""",
        (source, category, event, mode[0] if mode else "off", target, reply),
    )


def library_changes(db, before):
    after = library(db)
    if before == after:
        return
    edition = db.execute(
        "UPDATE account SET edition = edition + 1 RETURNING edition"
    ).fetchone()[0]
    event = "library:" + str(edition)
    publish(db, "desktop", "library", event)
    current = {app["id"]: app for app in after}
    for old in before:
        key = old["id"]
        source = "app:" + key
        if key not in current:
            db.execute("DELETE FROM rules WHERE source = ?", (source,))
            db.execute("UPDATE activity SET revoked = 1 WHERE source = ?", (source,))
        elif old != current[key]:
            publish(db, source, "listing", event)


def item(row):
    return {
        "id": row["id"],
        "category": row["category"],
        "source": None if row["revoked"] else row["source"],
        "priority": row["mode"] == "priority",
        "created": row["created"],
        "read": bool(row["read"]),
        "reply": bool(row["reply"]),
        "resolved": bool(row["resolved"]),
    }


def snapshot(db):
    records = db.execute("""SELECT * FROM activity WHERE mode != 'off'
                            ORDER BY mode = 'priority' DESC, id DESC""")
    return {
        "rules": [dict(r) for r in db.execute("SELECT * FROM rules")],
        "inbox": [item(row) for row in records],
        "cursor": db.execute("SELECT coalesce(max(id), 0) FROM activity").fetchone()[0],
    }


def destination(db, key):
    row = db.execute(
        """SELECT * FROM activity
                        WHERE id = ? AND revoked = 0 AND mode != 'off'""",
        (key,),
    ).fetchone()
    if not row:
        raise Fail("This update is unavailable.")
    source = row["source"]
    if source.startswith("app:"):
        target_for(db, source[4:])
    return {"source": source, "category": row["category"], "target": row["target"]}


def mark_read(db, ids):
    observed = parse(ids, limit=10000)
    if any(type(key) is not int or not 0 < key < 2**53 for key in observed):
        raise Fail("Invalid inbox selection.")
    result = db.execute(
        """UPDATE activity SET read = 1 WHERE mode != 'off' AND read = 0
                           AND id IN (SELECT value FROM json_each(?))""",
        (ids,),
    )
    return {"changed": result.rowcount}
