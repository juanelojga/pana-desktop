"""Request-bound proposals. Store opaque references only, never a chat transcript."""

import json
import re
from hashlib import sha256
from uuid import uuid4

import references
from organization import Stale
from pana_trick import Fail
from store import identifier, label, library, parse

UNAVAILABLE = "This draft is unavailable. Ask Pana for a new one."


def digest(value):
    return sha256(json.dumps(value, sort_keys=True).encode()).hexdigest()


def expire(db):
    db.execute("DELETE FROM drafts WHERE created < unixepoch() - 86400")
    db.execute("""UPDATE drafts SET status = 'failed' WHERE status = 'waiting'
                  AND created < unixepoch() - 600""")


def request(db, key):
    expire(db)
    row = db.execute(
        "SELECT id, status FROM drafts WHERE request = ?", (identifier(key),)
    ).fetchone()
    if row:
        if row["status"] in ("closed", "failed"):
            raise Fail(UNAVAILABLE)
        return {"draft": row["id"], "status": row["status"]}
    draft = uuid4().hex
    db.execute(
        "INSERT INTO drafts(id, request, status) VALUES (?, ?, 'waiting')", (draft, key)
    )
    return {"draft": draft, "status": "waiting"}


def fail(db, key):
    db.execute(
        "UPDATE drafts SET status = 'failed' WHERE request = ? AND status = 'waiting'",
        (identifier(key),),
    )
    return {}


def propose(db, request_id, name, items):
    expire(db)
    row = db.execute(
        "SELECT * FROM drafts WHERE request = ?", (identifier(request_id),)
    ).fetchone()
    if not row or row["status"] not in ("waiting", "ready"):
        raise Fail(UNAVAILABLE)
    name = label(name, 64)
    unique = []
    for ref in parse(items, limit=80):
        if ref is None:
            # One omitted source can be represented without guessing its identity.
            pass
        elif isinstance(ref, str) and ref.startswith("t:"):
            identifier(ref[2:])
        elif not isinstance(ref, str) or not re.fullmatch(r"[nf]:[0-9a-f]{32}", ref):
            raise Fail("Use verified references from Desktop.")
        if ref not in unique or ref is None:
            unique.append(ref)
    signature = digest([name, unique])
    if row["status"] == "waiting":
        choices = [[uuid4().hex, ref] for ref in unique]
        db.execute(
            """UPDATE drafts SET status = 'ready', name = ?, choices = ?, signature = ?
                      WHERE id = ?""",
            (name, json.dumps(choices), signature, row["id"]),
        )
    elif row["signature"] != signature:
        raise Fail("Ask for a new draft to change suggestions.")
    return {"draft": row["id"], "status": "ready"}


def discard(db, draft):
    # Retain only the request identity to reject delayed proposals.
    row = db.execute(
        """UPDATE drafts SET status = 'closed', name = NULL, choices = NULL,
                        signature = NULL WHERE id = ?""",
        (identifier(draft),),
    )
    if not row.rowcount:
        raise Fail(UNAVAILABLE)
    return {}


def sources(apps, refs):
    return {
        **{"t:" + a["id"]: a for a in apps},
        **{r["id"]: r["revision"] for r in refs},
    }


def describe(row, catalog):
    result = {"id": row["id"], "status": row["status"]}
    if row["status"] != "ready":
        return result
    choices, versions = [], []
    for key, ref in json.loads(row["choices"]):
        current = catalog.get(ref)
        versions.append([key, current])
        entry = {"id": key}
        if current:
            entry["ref"] = ref
        elif ref is None:
            entry["reason"] = "No supported link"
        elif ref.startswith("t:"):
            entry["reason"] = "Not in your library"
        else:
            entry["reason"] = "Access needs a new check"
        choices.append(entry)
    result.update(name=row["name"], choices=choices, version=digest(versions))
    return result


def snapshot(db, apps, refs):
    expire(db)
    catalog = sources(apps, refs)
    rows = db.execute(
        "SELECT * FROM drafts WHERE status != 'closed' ORDER BY rowid DESC"
    )
    return [describe(row, catalog) for row in rows]


def selected(db, data):
    expire(db)
    row = db.execute(
        "SELECT * FROM drafts WHERE id = ? AND status = 'ready'",
        (identifier(data.get("draft")),),
    ).fetchone()
    if not row:
        raise Fail(UNAVAILABLE)
    draft = describe(row, sources(library(db), references.snapshot(db)["refs"]))
    if draft["version"] != data.get("version"):
        raise Stale
    keys = data.get("selected")
    if (
        not isinstance(keys, list)
        or not 1 <= len(keys) <= 80
        or not all(isinstance(k, str) for k in keys)
        or len(set(keys)) != len(keys)
    ):
        raise Fail("Select at least one available item.")
    refs = [c["ref"] for c in draft["choices"] if c["id"] in keys and c.get("ref")]
    if len(refs) != len(keys):
        raise Fail("Select only available items from this draft.")
    return refs
