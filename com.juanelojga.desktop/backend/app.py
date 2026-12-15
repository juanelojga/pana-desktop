"""Pana Desktop's public handler registry and package manifest."""

import json
import sys

import alerts
import channels
import desks
import references
import rewind
from pana_trick import Fail
from store import (
    account,
    identifier,
    library,
    replace_library,
    requests,
    require_owner,
    trick,
)

TRICK_ID = "com.juanelojga.desktop"
MANIFEST = {
    "id": TRICK_ID,
    "name": "Pana Desktop",
    "version": "0.2.0",
    "icon": "hugeicons:grid-view",
    "entrypoint": "gui/index.html",
    "events": {},
    "queries": {},
    "links": {
        "draft": "a ready draft id, from workspace",
        "desk": "an active desk id, from workspace",
    },
}


def register(group, *fields):
    def decorate(fn):
        key = "schema" if group == "events" else "params"
        spec = {key: dict.fromkeys(fields, "string"), "handler": "scripts/run.sh"}
        if group == "queries":
            spec["returns"] = "object"
        MANIFEST[group][fn.__name__] = spec

        def run():
            require_owner()
            read = trick.payload if group == "events" else trick.param
            args = [read(field) for field in fields]
            with trick.db() as db:
                return fn(db, *args)

        return run

    return decorate


@trick.handler("overview")
@register("queries")
def overview(db):
    return {"tricks": len(library(db)), "desks": len(desks.snapshot(db))}


@trick.handler("workspace")
@register("queries")
def workspace(db):
    refs = references.snapshot(db)
    apps = library(db)
    return {
        **refs,
        **alerts.snapshot(db),
        "desks": desks.snapshot(db),
        "drafts": rewind.snapshot(db, apps, refs["refs"]),
        "scope": account(db),
        "library": apps,
        "channels": channels.snapshot(db, apps),
        "requests": requests(db),
        "synced": db.execute("SELECT synced FROM account").fetchone()[0],
    }


@trick.handler("request_channels")
@register("events", "request")
def request_channels(db, request):
    return channels.request(db, request)


@trick.handler("supply_channels")
@register("events", "request", "status", "share", "items")
def supply_channels(db, request, status, share, items):
    return channels.supply(db, request, status, share, items)


@trick.handler("clear_channels")
@register("events")
def clear_channels(db):
    db.execute("DELETE FROM channel_preview")
    return {}


@trick.handler("request_rewind")
@register("events", "request")
def request_rewind(db, request):
    return rewind.request(db, request)


@trick.handler("propose_desk")
@register("events", "request", "name", "items")
def propose_desk(db, request, name, items):
    return rewind.propose(db, request, name, items)


@trick.handler("fail_rewind")
@register("events", "request")
def fail_rewind(db, request):
    return rewind.fail(db, request)


@trick.handler("discard_draft")
@register("events", "draft")
def discard_draft(db, draft):
    return rewind.discard(db, draft)


@trick.handler("supply_references")
@register("events", "items")
def supply_references(db, items):
    return references.supply(db, items)


@trick.handler("invalidate_reference")
@register("events", "ref", "revision")
def invalidate_reference(db, ref, revision):
    return references.invalidate(db, ref, revision)


@trick.handler("media_target")
@register("queries", "desk", "item", "ref")
def media_target(db, desk, item, ref):
    return references.media(db, desks.get(db, desk), item, ref)


@trick.handler("edit_desks")
@register("events", "operation", "change")
def edit_desks(db, operation, change):
    return desks.edit(db, operation, change)


@trick.handler("receipt")
@register("queries", "operation")
def receipt(db, operation):
    return desks.receipt(db, operation)


@trick.handler("sync_library")
@register("events", "items")
def sync_library(db, items):
    return update_library(db, items)


def update_library(db, items):
    before = library(db)
    result = replace_library(db, items)
    alerts.library_changes(db, before)
    channels.prune(db, library(db))
    references.prune(db)
    return result


@trick.handler("set_rule")
@register("events", "source", "category", "mode")
def set_rule(db, source, category, mode):
    return alerts.set_rule(db, source, category, mode)


@trick.handler("alert_target")
@register("queries", "id")
def alert_target(db, id):
    return alerts.destination(db, id)


@trick.handler("mark_read")
@register("events", "ids")
def mark_read(db, ids):
    return alerts.mark_read(db, ids)


def card_target(db, key):
    if key.startswith("s:"):
        return channels.card_target(db, key)
    if key.startswith("d:"):
        desk = desks.get(db, key[2:])
        if desk["archived"]:
            raise Fail("This desk is unavailable.")
        return {
            "id": trick.env.get("TRICK_ID"),
            "desk": desk["id"],
            "name": desk["name"],
        }
    return references.card_target(db, key)


@trick.handler("request_open")
@register("events", "request", "id")
def request_open(db, request, id):
    card_target(db, id)
    db.execute("DELETE FROM requests WHERE created < unixepoch() - 3600")
    db.execute(
        "INSERT OR IGNORE INTO requests(id, target, status) VALUES (?, ?, 'pending')",
        (identifier(request), id),
    )
    row = db.execute(
        "SELECT target, status FROM requests WHERE id = ?", (request,)
    ).fetchone()
    if row["target"] != id:
        raise Fail("Use a fresh request.")
    return {"status": row["status"]}


@trick.handler("resolve_request")
@register("queries", "request")
def resolve_request(db, request):
    row = db.execute(
        """SELECT target FROM requests WHERE id = ? AND status = 'pending'
                        AND created >= unixepoch() - 600""",
        (request,),
    ).fetchone()
    if not row:
        raise Fail("This request has expired or already finished.")
    return {"target": card_target(db, row["target"])}


@trick.handler("card_result")
@register("events", "request", "status")
def card_result(db, request, status):
    if status not in ("ready", "failed", "unavailable"):
        raise Fail("Unknown response.")
    row = db.execute(
        """UPDATE requests SET status = ? WHERE id = ? AND status = 'pending'
                        AND created >= unixepoch() - 600 RETURNING target""",
        (status, request),
    ).fetchone()
    if row and row["target"].startswith("s:"):
        if status == "unavailable":
            db.execute("DELETE FROM channel_preview WHERE target = ?", (row["target"],))
        elif status == "ready":
            channels.card_target(db, row["target"])
    elif row and row["target"].startswith("d:"):
        if status == "ready":
            card_target(db, row["target"])
    elif row and row["target"].startswith("n:"):
        if status == "unavailable":
            references.invalidate(db, row["target"])
        elif status == "ready":
            references.card_target(db, row["target"])
    elif row and status == "unavailable":
        update_library(
            db, json.dumps([app for app in library(db) if app["id"] != row["target"]])
        )
    elif row:
        alerts.publish(
            db,
            "app:" + row["target"],
            "cards",
            "request:" + request,
            target=status,
            reply=status == "ready",
        )
    return {"status": requests(db).get(request, "unavailable")}


if __name__ == "__main__":
    if sys.argv[1:] == ["--manifest"]:
        print(json.dumps(MANIFEST, indent=2))
    else:
        trick.run()
