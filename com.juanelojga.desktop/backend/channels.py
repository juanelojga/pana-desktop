"""Owner-requested, short-lived previews. Channels owns history and read state."""

import json

from pana_trick import Fail
from store import identifier, label, library, parse

CHANNELS = "com.adolfo.channels"
REQUEST_TTL = 10 * 60
# Cover a quarter-hour routine plus a little scheduling delay.
PREVIEW_TTL = 20 * 60


def installed(apps):
    return any(app["id"] == CHANNELS for app in apps)


def request(db, key):
    target = CHANNELS if installed(library(db)) else ""
    db.execute(
        """INSERT OR REPLACE INTO channel_preview VALUES
           (1, ?, 'pending', ?, '[]', unixepoch() + ?)""",
        (identifier(key), target, REQUEST_TTL),
    )
    return {"status": "pending"}


def preview(item):
    if not isinstance(item, dict) or set(item) != {
        "id",
        "sender",
        "kind",
        "channel",
        "text",
        "sent",
        "unread",
    }:
        raise Fail("Check the message preview fields.")
    if (
        item["kind"] not in ("dm", "mention", "reply")
        or type(item["sent"]) is not int
        or not 0 < item["sent"] < 253402300800
        or item["unread"] is not None
        and type(item["unread"]) is not bool
    ):
        raise Fail("Check the message type, timestamp and unread state.")
    return {
        "id": identifier(item["id"]),
        "sender": label(item["sender"]),
        "kind": item["kind"],
        "channel": "" if item["kind"] == "dm" else label(item["channel"]),
        "text": label(item["text"], 140),
        "sent": item["sent"],
        "unread": item["unread"],
    }


def supply(db, key, status, share, items):
    local = installed(library(db))
    if share and (local or status != "ready"):
        raise Fail("Unexpected share.")
    target = CHANNELS if local else ""
    if not local and status == "ready":
        target = "s:" + identifier(share)
    if status not in ("ready", "unavailable", "failed"):
        raise Fail("Unknown preview status.")
    rows = [preview(entry) for entry in parse(items, limit=6)]
    if len({r["id"] for r in rows}) != len(rows) or (status != "ready" and rows):
        raise Fail("Supply distinct previews only when ready.")
    rows.sort(key=lambda row: row["sent"], reverse=True)
    updated = db.execute(
        """UPDATE channel_preview SET status = ?, target = ?, items = ?, expires = unixepoch() + ?
           WHERE request = ? AND status = 'pending' AND expires > unixepoch()""",
        (
            status,
            target,
            json.dumps(rows),
            PREVIEW_TTL if status == "ready" else REQUEST_TTL,
            key,
        ),
    )
    if not updated.rowcount:
        raise Fail("Request fresh previews from Home.")
    return {"status": status}


def prune(db, apps):
    # Never carry previews across a transition between a shared and a local target.
    if installed(apps):
        db.execute("DELETE FROM channel_preview WHERE target != ?", (CHANNELS,))
    else:
        db.execute("DELETE FROM channel_preview WHERE target = ?", (CHANNELS,))
    db.execute("DELETE FROM channel_preview WHERE expires <= unixepoch()")


def snapshot(db, apps):
    prune(db, apps)
    row = db.execute("SELECT * FROM channel_preview").fetchone()
    if not row:
        if not installed(apps):
            return None
        return {"target": CHANNELS, "status": "idle", "items": []}
    return {
        "target": row["target"],
        "status": row["status"],
        "items": json.loads(row["items"]),
        "expires": row["expires"],
    }


def card_target(db, key):
    if not db.execute(
        """SELECT 1 FROM channel_preview
           WHERE target = ? AND status = 'ready' AND expires > unixepoch()""",
        (key,),
    ).fetchone():
        raise Fail("Refresh Channels to check access.")
    return {"id": CHANNELS, "share": key[2:], "name": "Channels"}
