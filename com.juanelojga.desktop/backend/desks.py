"""Atomic operations on shared membership. Slots never leave the device."""
from copy import deepcopy
import hashlib
import json
import unicodedata
from uuid import uuid4

import references
from pana_trick import Fail
from store import identifier, label, parse, target_for


class Stale(Exception):
    """No changes have been persisted. The caller must review current membership."""


def folded(name):
    return unicodedata.normalize("NFKC", name).casefold()


def snapshot(db):
    return [json.loads(row[0]) for row in db.execute("SELECT body FROM desks ORDER BY rowid")]


def get(db, key):
    row = db.execute("SELECT body FROM desks WHERE id = ?", (identifier(key),)).fetchone()
    if not row:
        raise Fail("This desk is unavailable.")
    return json.loads(row[0])


def named(db, name):
    row = db.execute("SELECT body FROM desks WHERE folded = ?", (folded(name),)).fetchone()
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
    return {"name": name, "cover": cover,
            "subtitle": label(subtitle, 90) if subtitle != "" else ""}


def locate(desk, item):
    key = identifier(item)
    for placement in desk["items"]:
        if placement["id"] == key:
            return placement
    raise Stale


def find_ref(desk, ref):
    for placement in desk["items"]:
        for entry in placement.get("children", [placement]):
            if entry["ref"] == ref:
                return placement
    return None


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
        desk = dict(settings(self.db, data), id=uuid4().hex, rev=0, archived=False, items=[])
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

    def apply(self, data):
        kind = data.get("kind")
        if kind == "create":
            desk = self.create(data)
            result = {"desk": desk["id"]}
            if "include" in data:
                result.update(add(self.db, desk, data["include"]))
            return result
        desk = self.load(data.get("desk"), data.get("rev"))
        result = {"desk": desk["id"]}
        if kind == "rename":
            desk.update(settings(self.db, data, desk))
        elif kind == "add":
            result.update(add(self.db, desk, data.get("ref")))
        elif kind == "relink":
            entry = locate(desk, data.get("item"))
            ref = data.get("ref")
            verify_ref(self.db, ref)
            if "ref" not in entry or ref[:2] != entry["ref"][:2] or ref[:2] not in ("n:", "f:"):
                raise Fail("Choose a reference of the same type.")
            if find_ref(desk, ref):
                raise Fail("This desk already contains that reference.")
            entry["ref"] = ref
            result["focus"] = entry["id"]
        elif kind == "remove":
            desk["items"].remove(locate(desk, data.get("item")))
        else:
            raise Fail("Unsupported edit.")
        return result

    def commit(self):
        changes = {}
        for key, desk in self.desks.items():
            if self.before[key] == desk:
                continue
            if len(desk["items"]) > 500:
                raise Fail("This desk is full.")
            desk["rev"] += 1
            self.db.execute("""INSERT INTO desks VALUES (?, ?, ?)
                               ON CONFLICT(id) DO UPDATE SET folded = excluded.folded, body = excluded.body""",
                            (key, folded(desk["name"]), json.dumps(desk)))
            changes[key] = {"before": self.before[key], "rev": desk["rev"]}
        return changes


def receipt(db, operation, signature=None):
    row = db.execute("SELECT * FROM receipts WHERE operation = ?", (identifier(operation),)).fetchone()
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
    except Stale:
        return {"conflict": True, "found": False}
    changes = work.commit()
    result.update(found=True, operation=operation)
    db.execute("UPDATE receipts SET history = NULL WHERE history IS NOT NULL AND created < unixepoch() - 86400")
    db.execute("INSERT INTO receipts(operation, signature, result, history) VALUES (?, ?, ?, ?)",
               (operation, signature, json.dumps(result), json.dumps(changes) if changes else None))
    return result
