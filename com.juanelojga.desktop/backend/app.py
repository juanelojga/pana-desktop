"""Pana Desktop's public handler registry and package manifest."""
import json
import sys

import alerts
import desks
import references

from pana_trick import Fail
from store import trick, account, require_owner, library, replace_library, identifier, requests

TRICK_ID = "com.juanelojga.desktop"
MANIFEST = {
    "id": TRICK_ID, "name": "Pana Desktop", "version": "0.2.0",
    "icon": "hugeicons:grid-view", "entrypoint": "gui/index.html",
    "events": {}, "queries": {},
}


def register(group, *fields):
    def decorate(fn):
        key = "schema" if group == "events" else "params"
        spec = {key: dict.fromkeys(fields, "string"), "handler": "scripts/run.sh"}
        if group == "queries":
            spec["returns"] = "object"
        MANIFEST[group][fn.__name__] = spec

        @trick.handler(fn.__name__)
        def run():
            require_owner()
            read = trick.payload if group == "events" else trick.param
            args = [read(field) for field in fields]
            with trick.db() as db:
                return fn(db, *args)
        return fn
    return decorate


@register("queries")
def overview(db):
    return {"tricks": len(library(db)), "desks": len(desks.snapshot(db))}


@register("queries")
def workspace(db):
    return {**references.snapshot(db), **alerts.snapshot(db), "desks": desks.snapshot(db), "scope": account(db), "library": library(db), "requests": requests(db),
            "synced": db.execute("SELECT synced FROM account").fetchone()[0]}


@register("events", "items")
def supply_references(db, items):
    return references.supply(db, items)


@register("events", "ref", "revision")
def invalidate_reference(db, ref, revision):
    return references.invalidate(db, ref, revision)


@register("queries", "desk", "item", "ref")
def media_target(db, desk, item, ref):
    return references.media(db, desks.get(db, desk), item, ref)


@register("events", "operation", "change")
def edit_desks(db, operation, change):
    return desks.edit(db, operation, change)


@register("queries", "operation")
def receipt(db, operation):
    return desks.receipt(db, operation)


@register("events", "items")
def sync_library(db, items):
    before = library(db)
    result = replace_library(db, items)
    alerts.library_changes(db, before)
    references.prune(db)
    return result


@register("events", "source", "category", "mode")
def set_rule(db, source, category, mode):
    return alerts.set_rule(db, source, category, mode)


@register("queries", "id")
def alert_target(db, id):
    return alerts.destination(db, id)


@register("events", "ids")
def mark_read(db, ids):
    return alerts.mark_read(db, ids)


@register("events", "request", "id")
def request_open(db, request, id):
    references.card_target(db, id)
    db.execute("DELETE FROM requests WHERE created < unixepoch() - 3600")
    db.execute("INSERT OR IGNORE INTO requests(id, target, status) VALUES (?, ?, 'pending')",
               (identifier(request), id))
    row = db.execute("SELECT target, status FROM requests WHERE id = ?", (request,)).fetchone()
    if row["target"] != id:
        raise Fail("Use a fresh request.")
    return {"status": row["status"]}


@register("queries", "request")
def resolve_request(db, request):
    row = db.execute("""SELECT target FROM requests WHERE id = ? AND status = 'pending'
                        AND created >= unixepoch() - 600""", (request,)).fetchone()
    if not row:
        raise Fail("This request has expired or already finished.")
    return {"target": references.card_target(db, row["target"])}


@register("events", "request", "status")
def card_result(db, request, status):
    if status not in ("ready", "failed", "unavailable"):
        raise Fail("Unknown response.")
    row = db.execute("""UPDATE requests SET status = ? WHERE id = ? AND status = 'pending'
                        AND created >= unixepoch() - 600 RETURNING target""",
                     (status, request)).fetchone()
    if row and row["target"].startswith("n:"):
        if status == "unavailable":
            references.invalidate(db, row["target"])
        elif status == "ready":
            references.card_target(db, row["target"])
    elif row and status == "unavailable":
        sync_library(db, json.dumps([app for app in library(db) if app["id"] != row["target"]]))
    elif row:
        alerts.publish(db, "app:" + row["target"], "cards", "request:" + request,
                       target=status, reply=status == "ready")
    return {"status": requests(db).get(request, "unavailable")}


if __name__ == "__main__":
    if sys.argv[1:] == ["--manifest"]:
        print(json.dumps(MANIFEST, indent=2))
    else:
        trick.run()
