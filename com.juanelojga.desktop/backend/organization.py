"""One-level stacks and guarded inverse edits, expressed in placement IDs."""

from uuid import uuid4

from pana_trick import Fail
from store import identifier, label


class Stale(Exception):
    """The caller must review current membership before continuing."""


def find_ref(desk, ref):
    for placement in desk["items"]:
        for entry in placement.get("children", [placement]):
            if entry["ref"] == ref:
                return placement
    return None


def locate(desk, key, nested=False):
    identifier(key)
    for item in desk["items"]:
        if item["id"] == key:
            return item, desk["items"]
        if nested:
            for child in item.get("children", []):
                if child["id"] == key:
                    return child, item["children"]
    raise Stale


def as_stack(desk, key):
    item, _ = locate(desk, key)
    if "children" not in item:
        raise Fail("Choose a stack.")
    return item


def group(desk, data):
    keys = data.get("items")
    if (
        not isinstance(keys, list)
        or not 2 <= len(keys) <= 500
        or not all(isinstance(k, str) for k in keys)
        or len(set(keys)) != len(keys)
    ):
        raise Fail("Select at least two distinct items.")
    members = [locate(desk, key)[0] for key in keys]
    if any("children" in i for i in members):
        raise Fail("A stack cannot contain another stack.")
    stack = {
        "name": label(data.get("name"), 64),
        "id": uuid4().hex,
        "children": members,
    }
    # Replace the first selection at its original position even if selection
    # order differs from membership order or the other device's visual order.
    desk["items"] = [
        stack if i["id"] == keys[0] else i
        for i in desk["items"]
        if i["id"] not in keys[1:]
    ]
    return stack["id"]


def expand(desk, key):
    stack = as_stack(desk, key)
    index = desk["items"].index(stack)
    desk["items"][index : index + 1] = stack["children"]
    return stack["children"][0]["id"] if stack["children"] else None


def stack_change(desk, data):
    stack = as_stack(desk, data.get("stack"))
    if data["kind"] == "rename_stack":
        stack["name"] = label(data.get("name"), 64)
    elif data["kind"] == "put_in_stack":
        item, parent = locate(desk, data.get("item"))
        if "children" in item:
            raise Fail("A stack cannot contain another stack.")
        parent.remove(item)
        stack["children"].append(item)
    else:
        item, parent = locate(desk, data.get("item"), nested=True)
        if parent is not stack["children"]:
            raise Stale
        parent.remove(item)
        desk["items"].append(item)
        return item["id"]
    return stack["id"]


def transfer(source, destination, data, verify):
    item, parent = locate(source, data.get("item"), nested=True)
    for entry in item.get("children", [item]):
        verify(entry["ref"])
        existing = find_ref(destination, entry["ref"])
        if existing:
            return {
                "desk": destination["id"],
                "focus": existing["id"],
                "duplicate": True,
            }
    if data["kind"] == "copy":
        item = {**item, "id": uuid4().hex}
        if "children" in item:
            item["children"] = [{**c, "id": uuid4().hex} for c in item["children"]]
    else:
        parent.remove(item)
    destination["items"].append(item)
    return {"desk": destination["id"], "focus": item["id"]}


def undo_fields(desk, before, after):
    # Never roll a whole desk back over someone else's work. Compare only the
    # placements and metadata the original edit actually changed.
    if before is None:
        if desk != after:
            raise Stale
        desk["archived"] = True
        return
    if desk["archived"] != after["archived"]:
        raise Stale
    for field in ("name", "cover", "subtitle", "archived"):
        if before[field] != after[field]:
            if desk[field] != after[field]:
                raise Stale
            desk[field] = before[field]
    prior, expected, actual = [
        {item["id"]: item for item in d["items"]} for d in (before, after, desk)
    ]
    changed = {
        key
        for key in prior.keys() | expected.keys()
        if prior.get(key) != expected.get(key)
    }
    if any(actual.get(key) != expected.get(key) for key in changed):
        raise Stale
    remaining = [i for i in desk["items"] if i["id"] not in changed]
    for index, previous in enumerate(before["items"]):
        if previous["id"] in changed:
            remaining.insert(index, previous)
    desk["items"] = remaining


def validate_items(desk):
    keys, refs = set(), set()
    for item in desk["items"]:
        if "children" in item:
            if item["id"] in keys:
                raise Stale
            keys.add(item["id"])
        for child in item.get("children", [item]):
            if child["id"] in keys or child["ref"] in refs:
                raise Stale
            keys.add(child["id"])
            refs.add(child["ref"])
    if len(keys) > 500:
        raise Fail("This desk is full.")
