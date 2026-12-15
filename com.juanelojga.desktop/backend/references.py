"""Short-lived owner confirmations. No URLs, tickets, file bodies or inferred destinations."""

import json
import re
from datetime import date
from hashlib import sha256
from uuid import uuid4

from pana_trick import Fail
from store import label, library, parse, target_for

MAX_AGE = 600


def now(db):
    return db.execute("SELECT unixepoch()").fetchone()[0]


def invalidate(db, ref, revision=None):
    row = db.execute(
        """UPDATE refs SET title = NULL, locator = NULL, uploaded = NULL, excerpt = NULL,
                        expires = 0, revision = revision + 1
                        WHERE id = ? AND locator IS NOT NULL AND (? IS NULL OR revision = ?)""",
        (ref, revision, revision),
    )
    if row.rowcount:
        db.execute(
            "UPDATE requests SET status = 'unavailable' WHERE target = ? AND status = 'pending'",
            (ref,),
        )
    return {"changed": row.rowcount}


def prune(db):
    owners = {
        item["id"] for item in library(db) if item["name"].casefold() == "notepad"
    }
    for row in db.execute(
        "SELECT id, owner, kind, expires FROM refs WHERE locator IS NOT NULL"
    ).fetchall():
        if row["expires"] <= now(db) or (
            row["kind"] == "note" and row["owner"] not in owners
        ):
            invalidate(db, row["id"])


def note_owner(db, key):
    app = target_for(db, key)
    if app["name"].casefold() != "notepad":
        raise Fail("Check the installed Notepad trick.")
    return app["id"]


def clean(value, length=200):
    text = label(value, length)
    if text != value or any(
        c in text for c in ("?", "#", "\\", "%", "://", "ticket=", "token=")
    ):
        raise Fail("Use the exact reference, without a link or credentials.")
    return text


def supply_one(db, data):
    if not isinstance(data, dict):
        raise Fail("Check the selected references.")
    if set(data) == {"ref", "available"} and data["available"] is False:
        if not isinstance(data["ref"], str):
            raise Fail("Invalid reference.")
        invalidate(db, data["ref"])
        return data["ref"]
    kind = data.get("kind")
    uploaded = excerpt = None
    if kind == "note" and set(data) <= {
        "kind",
        "owner",
        "path",
        "approved",
        "sensitive",
        "excerpt",
    }:
        owner = note_owner(db, data.get("owner"))
        locator = clean(data.get("path"), 512)
        parts = locator.removeprefix("/").split("/")
        if any(part in ("", ".", "..") for part in parts) or ":" in locator:
            raise Fail("Check the exact Notepad path.")
        title = parts[-1].removesuffix(".md") or parts[-1]
        if (
            data.get("sensitive") is False
            and data.get("approved") is True
            and data.get("excerpt")
        ):
            excerpt = clean(data["excerpt"], 140)
    elif kind == "file" and set(data) <= {"kind", "file", "name", "date"}:
        owner = "media"
        locator = clean(data.get("file"), 240)
        if not re.fullmatch(r"[\w-][\w. ()-]*", locator):
            raise Fail("Use one exact media filename.")
        title = clean(data.get("name", locator), 240)
        if "/" in title:
            raise Fail("Use a filename without a folder.")
        try:
            uploaded = date.fromisoformat(data.get("date")).isoformat()
        except (ValueError, TypeError):
            raise Fail("Supply the original upload date.") from None
    else:
        raise Fail("Check the reference type and fields.")
    fingerprint = sha256(
        json.dumps([kind, owner, locator, uploaded]).encode()
    ).hexdigest()
    key = kind[0] + ":" + uuid4().hex
    row = db.execute(
        """INSERT INTO refs VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
                        ON CONFLICT(fingerprint) DO UPDATE SET title = excluded.title,
                            locator = excluded.locator, uploaded = excluded.uploaded,
                            excerpt = excluded.excerpt, expires = excluded.expires,
                            revision = refs.revision + 1 RETURNING id""",
        (
            key,
            fingerprint,
            kind,
            owner,
            locator,
            title,
            uploaded,
            excerpt,
            now(db) + MAX_AGE,
        ),
    )
    return row.fetchone()[0]


def supply(db, items):
    refs = [supply_one(db, item) for item in parse(items, limit=80)]
    db.execute("UPDATE account SET ref_sync = ref_sync + 1")
    return {"refs": refs}


def snapshot(db):
    prune(db)
    records = []
    for row in db.execute(
        "SELECT * FROM refs WHERE locator IS NOT NULL ORDER BY rowid DESC"
    ):
        ref = {key: row[key] for key in ("id", "kind", "title", "revision", "expires")}
        if row["kind"] == "note":
            ref.update(path=row["locator"], owner=row["owner"])
            if row["excerpt"]:
                ref["excerpt"] = row["excerpt"]
        else:
            ref["date"] = row["uploaded"]
        records.append(ref)
    return {
        "refs": records,
        "serverTime": now(db),
        "refSync": db.execute("SELECT ref_sync FROM account").fetchone()[0],
    }


def resolve(db, key):
    row = db.execute(
        "SELECT * FROM refs WHERE id = ? AND expires > unixepoch() AND locator IS NOT NULL",
        (key,),
    ).fetchone()
    if not row:
        raise Fail("This reference needs a new access check.")
    if row["kind"] == "note":
        note_owner(db, row["owner"])
    return row


def card_target(db, key):
    if not key.startswith("n:"):
        return target_for(db, key)
    row = resolve(db, key)
    return {"id": row["owner"], "kind": "note", "path": row["locator"]}


def media(db, desk, item, ref):
    if not ref.startswith("f:") or desk["archived"]:
        raise Fail("File unavailable.")
    for slot in desk["items"]:
        for entry in slot.get("children", [slot]):
            if entry["id"] == item and entry["ref"] == ref:
                row = resolve(db, ref)
                return {
                    "file": row["locator"],
                    "name": row["title"],
                    "revision": row["revision"],
                }
    raise Fail("File unavailable.")
