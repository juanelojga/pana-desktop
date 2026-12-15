"""Atomic operations on shared membership. Slots never leave the device."""

import hashlib
import json
import unicodedata
from copy import deepcopy
from uuid import uuid4

import references
import rewind
from organization import (
    Stale,
    expand,
    find_ref,
    group,
    locate,
    stack_change,
    transfer,
    undo_fields,
    validate_items,
)
from pana_trick import Fail
from store import identifier, label, parse, target_for


def folded(name):
    return unicodedata.normalize("NFKC", name).casefold()


def snapshot(db):
    return [
        json.loads(row[0])
        for row in db.execute("SELECT body FROM desks ORDER BY rowid")
    ]


def get(db, key):
    row = db.execute(
        "SELECT body FROM desks WHERE id = ?", (identifier(key),)
    ).fetchone()
    if not row:
        raise Fail("This desk is unavailable.")
    return json.loads(row[0])


def named(db, name):
    row = db.execute(
        "SELECT body FROM desks WHERE folded = ?", (folded(name),)
    ).fetchone()
    return json.loads(row[0]) if row else None


def settings(db, data, current=None):
    name = label(data.get("name"), 64)
    match = named(db, name)
    if match and (not current or current["id"] != match["id"]):
        raise Fail("A desk already has this name. Choose another name.")
    previous = current or {}
    cover = data.get("cover", previous.get("cover", "valley"))
    if cover not in ("valley", "studio", "plain"):
        raise Fail("Select a cover from the list.")
    subtitle = data.get("subtitle", previous.get("subtitle", ""))
    return {
        "name": name,
        "cover": cover,
        "subtitle": label(subtitle, 90) if subtitle != "" else "",
    }


def verify_ref(db, ref):
    if isinstance(ref, str) and ref.startswith(("n:", "f:")):
        references.resolve(db, ref)
        return
    if not isinstance(ref, str) or not ref.startswith("t:"):
        raise Fail("This shortcut is unavailable.")
    target_for(db, ref[2:])


def add(db, desk, ref):
    verify_ref(db, ref)
    existing = find_ref(desk, ref)
    if existing:
        return {"focus": existing["id"], "duplicate": True}
    new = {"id": uuid4().hex, "ref": ref}
    desk["items"].append(new)
    return {"focus": new["id"]}


class Edit:
    def __init__(self, db):
        self.db = db
        self.before = {}
        self.desks = {}

    def create(self, data):
        desk = dict(
            settings(self.db, data), id=uuid4().hex, rev=0, archived=False, items=[]
        )
        self.before[desk["id"]] = None
        self.desks[desk["id"]] = desk
        return desk

    def load(self, key, rev, archived=False):
        desk = get(self.db, key)
        if type(rev) is not int or rev != desk["rev"] or desk["archived"] != archived:
            raise Stale
        if key in self.desks:
            raise Fail("Choose another desk.")
        self.before[key] = deepcopy(desk)
        self.desks[key] = desk
        return desk

    def save_draft(self, data):
        refs = rewind.selected(self.db, data)
        name = label(data.get("name"), 64)
        match = named(self.db, name)
        if data.get("desk") != (match and match["id"]):
            raise Stale
        desk = (
            self.load(match["id"], data.get("rev"))
            if match
            else self.create({"name": name})
        )
        result = {"desk": desk["id"], "added": 0}
        for ref in refs:
            placed = add(self.db, desk, ref)
            if not placed.get("duplicate"):
                if not result["added"]:
                    result["focus"] = placed["focus"]
                result["added"] += 1
        if not result["added"]:
            result.update(duplicate=True, focus=placed["focus"])
        return result

    def apply(self, data):
        kind = data.get("kind")
        if kind == "rewind":
            return self.save_draft(data)
        if kind == "create":
            desk = self.create(data)
            result = {"desk": desk["id"]}
            if "include" in data:
                result.update(add(self.db, desk, data["include"]))
            return result
        if kind == "undo":
            return self.undo(data.get("original"))
        desk = self.load(data.get("desk"), data.get("rev"), archived=kind == "restore")
        result = {"desk": desk["id"]}
        if kind == "rename":
            desk.update(settings(self.db, data, desk))
        elif kind == "add":
            result.update(add(self.db, desk, data.get("ref")))
        elif kind == "relink":
            entry, _ = locate(desk, data.get("item"), nested=True)
            ref = data.get("ref")
            verify_ref(self.db, ref)
            if (
                "ref" not in entry
                or ref[:2] != entry["ref"][:2]
                or ref[:2] not in ("n:", "f:")
            ):
                raise Fail("Choose a reference of the same type.")
            if find_ref(desk, ref):
                raise Fail("This desk already contains that reference.")
            entry["ref"] = ref
            result["focus"] = entry["id"]
        elif kind == "remove":
            item, parent = locate(desk, data.get("item"), nested=True)
            if item.get("children"):
                raise Fail("Ungroup the stack before removing it.")
            parent.remove(item)
        elif kind in ("move", "copy"):
            destination = self.load(data.get("to"), data.get("toRev"))
            return transfer(
                desk, destination, data, lambda ref: verify_ref(self.db, ref)
            )
        elif kind == "group":
            result["focus"] = group(desk, data)
        elif kind == "ungroup":
            result["focus"] = expand(desk, data.get("item"))
        elif kind in ("rename_stack", "put_in_stack", "take_out"):
            result["focus"] = stack_change(desk, data)
        elif kind == "finish":
            if data.get("confirmed") is not True:
                raise Fail("Confirm before finishing a desk.")
            desk["archived"] = True
        elif kind == "restore":
            # Keep unavailable IDs as neutral slots. Never copy old titles or
            # snapshots from history back into the authoritative catalog.
            references.prune(self.db)
            desk["archived"] = False
        else:
            raise Fail("Unsupported edit.")
        return result

    def undo(self, original):
        row = self.db.execute(
            """SELECT history FROM receipts WHERE operation = ?
                                 AND created >= unixepoch() - 86400""",
            (identifier(original),),
        ).fetchone()
        if not row or not row["history"]:
            raise Fail("This edit can no longer be undone.")
        changes = json.loads(row["history"])
        for key, history in changes.items():
            if "after" not in history:
                raise Fail("This edit can no longer be undone.")
            after = history["after"]
            current = get(self.db, key)
            desk = self.load(key, current["rev"], archived=after["archived"])
            undo_fields(desk, history["before"], after)
            match = named(self.db, desk["name"])
            if match and match["id"] != key:
                raise Stale
        return {"desk": next(iter(changes))}

    def commit(self):
        changes = {}
        for key, desk in self.desks.items():
            if self.before[key] == desk:
                continue
            desk["rev"] += 1
            self.db.execute(
                """INSERT INTO desks VALUES (?, ?, ?)
                               ON CONFLICT(id) DO UPDATE SET folded = excluded.folded, body = excluded.body""",
                (key, folded(desk["name"]), json.dumps(desk)),
            )
            changes[key] = {"before": self.before[key], "after": desk}
        return changes


def receipt(db, operation, signature=None):
    row = db.execute(
        "SELECT * FROM receipts WHERE operation = ?", (identifier(operation),)
    ).fetchone()
    if not row:
        return {"found": False}
    if signature and row["signature"] != signature:
        raise Fail("This operation was already used for another change.")
    return json.loads(row["result"])


def edit(db, operation, change):
    data = parse(change, kind=dict, limit=16)
    signature = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()
    prior = receipt(db, operation, signature)
    if prior["found"]:
        return prior
    work = Edit(db)
    try:
        result = work.apply(data)
        for desk in work.desks.values():
            validate_items(desk)
    except Stale:
        conflict = {"conflict": True, "found": False}
        if data.get("kind") == "rewind":
            match = named(db, label(data.get("name"), 64))
            conflict["match"] = match and match["id"]
        return conflict
    changes = work.commit()
    if data.get("kind") == "rewind":
        rewind.discard(db, data["draft"])
    if data.get("kind") == "undo":
        db.execute(
            "UPDATE receipts SET history = NULL WHERE operation = ?",
            (data["original"],),
        )
        changes = {}
    result.update(found=True, operation=operation, undoable=bool(changes))
    db.execute(
        "UPDATE receipts SET history = NULL WHERE history IS NOT NULL AND created < unixepoch() - 86400"
    )
    db.execute(
        "INSERT INTO receipts(operation, signature, result, history) VALUES (?, ?, ?, ?)",
        (
            operation,
            signature,
            json.dumps(result),
            json.dumps(changes) if changes else None,
        ),
    )
    return result
