import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

PACKAGE = Path(__file__).resolve().parents[2] / "com.juanelojga.desktop"
APPS = [
    {"id": "test.todo", "name": "Todo Lists", "icon": "checkmark-circle-02"},
    {"id": "test.notes", "name": "Notepad", "icon": "file-01"},
]


class DesktopTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.env = {"HOME": tmp.name, "PATH": os.environ["PATH"], "TRICK_ID": PACKAGE.name,
                    "TRICK_APP_SUPPORT": tmp.name + "/store", "TRICK_CALLER_ROLE": "owner"}
        self.install()

    def install(self):
        subprocess.run(["./install.sh"], cwd=PACKAGE, env=self.env, check=True, timeout=10)
        self.manifest = json.loads((PACKAGE / "manifest.json").read_text())

    def call(self, name, *, fails=False, **fields):
        env = self.env.copy()
        if name in self.manifest.get("queries", {}):
            spec = self.manifest["queries"][name]
            self.assertEqual(set(spec["params"]), set(fields))
            env["TRICK_QUERY"] = name
            env.update({"TRICK_PARAM_" + k.upper(): v for k, v in fields.items()})
        else:
            spec = self.manifest["events"][name]
            self.assertEqual(set(spec["schema"]), set(fields))
            env["TRICK_EVENT"] = name
            env.update({"TRICK_PAYLOAD_" + k.upper(): json.dumps(v) for k, v in fields.items()})
        script = PACKAGE / spec["handler"]
        self.assertTrue(os.access(script, os.X_OK))
        run = subprocess.run(["bash", str(script)], cwd=PACKAGE, env=env, check=True,
                             capture_output=True, text=True, timeout=10)
        self.assertEqual(run.stderr, "")
        result = json.loads(run.stdout)
        self.assertEqual(result["ok"], not fails, result)
        return result

    def sync(self, items=APPS, **kwargs):
        return self.call("sync_library", items=json.dumps(items), **kwargs)

    def test_owner_library_preserves_order_and_install_scope(self):
        first = self.call("workspace")
        self.assertEqual(first["library"], [])
        self.sync()
        self.install()
        second = self.call("workspace")
        self.assertEqual(second["scope"], first["scope"])
        self.assertEqual(second["library"], APPS)
        self.sync([APPS[0], APPS[0]], fails=True)
        self.assertEqual(self.call("workspace")["library"], APPS)
        for role in ["guest", "", "unknown"]:
            self.env["TRICK_CALLER_ROLE"] = role
            self.assertNotIn("library", self.call("workspace", fails=True))
            self.sync([], fails=True)

    def test_open_request_rechecks_the_library_and_deduplicates(self):
        self.sync()
        ask = {"request": "one", "id": "test.todo"}
        self.call("request_open", **ask)
        self.call("request_open", **ask)
        self.assertEqual(self.call("resolve_request", request="one")["target"], APPS[0])
        self.assertEqual(self.call("workspace")["requests"], {"one": "pending"})
        self.call("card_result", request="one", status="ready")
        self.assertEqual(self.call("workspace")["requests"]["one"], "ready")
        self.call("request_open", request="two", id="test.todo")
        self.sync([APPS[1]])
        self.call("resolve_request", request="two", fails=True)
        self.call("request_open", request="three", id="test.todo", fails=True)
        self.assertEqual(self.call("workspace")["requests"]["two"], "unavailable")

    def rule(self, source="desktop", category="library", mode="priority", **kw):
        return self.call("set_rule", source=source, category=category, mode=mode, **kw)

    def test_real_library_events_are_opt_in_and_scoped_by_source(self):
        self.sync()
        self.assertEqual(self.call("workspace")["inbox"], [])
        self.rule()
        self.rule("app:test.todo", "listing", "inbox")
        self.rule("app:test.notes", "listing", "priority")
        self.rule("app:test.uninstalled", "listing", fails=True)
        self.rule("app:test.todo", "completed", fails=True)
        self.rule(mode="push", fails=True)
        changed = [dict(a, name=a["name"] + " Updated") for a in APPS]
        self.sync(changed)
        self.sync(changed)
        inbox = self.call("workspace")["inbox"]
        self.assertEqual(len(inbox), 3)
        self.assertEqual([i["priority"] for i in inbox], [True, True, False])
        self.assertEqual(len({i["id"] for i in inbox}), 3)
        self.assertFalse(any(i["read"] for i in inbox))
        self.rule(mode="off")
        self.sync(changed[::-1])
        self.rule()
        self.sync(changed[::-1])
        current = self.call("workspace")["inbox"]
        self.assertEqual([i["id"] for i in current], [i["id"] for i in inbox])
        self.assertEqual([i["category"] for i in current if i["resolved"]], ["library"])
        self.sync(APPS)
        self.call("mark_read", ids=json.dumps([i["id"] for i in inbox]))
        self.call("mark_read", ids=json.dumps([i["id"] for i in inbox]))
        arrived = self.call("workspace")["inbox"]
        self.assertEqual(sum(not i["read"] for i in arrived), 3)
        self.assertEqual(len(arrived), 6)
        self.assertTrue(all(i["read"] for i in arrived if i["id"] in {j["id"] for j in inbox}))

    def test_card_status_deduplication_and_revocation(self):
        self.sync()
        self.rule("app:test.todo", "cards")
        self.call("card_result", request="absent", status="ready")
        self.assertEqual(self.call("workspace")["inbox"], [])
        self.call("request_open", request="abc", id="test.todo")
        for _ in range(2):
            self.call("card_result", request="abc", status="ready")
        item, = self.call("workspace")["inbox"]
        self.assertTrue(item["reply"])
        self.assertEqual(self.call("alert_target", id=str(item["id"]))["source"], "app:test.todo")
        self.assertFalse(self.call("workspace")["inbox"][0]["read"])
        self.sync([])
        self.call("alert_target", id=str(item["id"]), fails=True)
        stale, = self.call("workspace")["inbox"]
        self.assertEqual(stale["source"], None)
        self.assertFalse(stale["read"])
        self.sync()
        self.assertEqual(self.call("workspace")["rules"], [])
        self.assertIsNone(self.call("workspace")["inbox"][0]["source"])
        self.env["TRICK_CALLER_ROLE"] = "guest"
        self.rule(fails=True)
        self.call("mark_read", ids="[1]", fails=True)

    def edit(self, kind, *, operation=None, fails=False, **data):
        import uuid
        return self.call("edit_desks", operation=operation or uuid.uuid4().hex,
                         change=json.dumps({"kind": kind, **data}), fails=fails)

    def test_create_rename_and_recover_without_duplicating(self):
        self.edit("create", name=" ", fails=True)
        result = self.edit("create", operation="create1", name="Cuenca")
        self.assertEqual(result, self.edit("create", operation="create1", name="Cuenca"))
        self.assertEqual(result, self.call("receipt", operation="create1"))
        self.assertFalse(self.call("receipt", operation="missing")["found"])
        self.edit("create", operation="create1", name="Studio", fails=True)
        self.edit("create", name=" cuenca  ", fails=True)
        desk, = self.call("workspace")["desks"]
        self.assertEqual(desk["id"], result["desk"])
        self.edit("rename", desk=desk["id"], rev=desk["rev"], name="Viaje", cover="studio")
        conflict = self.edit("rename", desk=desk["id"], rev=desk["rev"], name="Stale")
        self.assertTrue(conflict["conflict"])
        final, = self.call("workspace")["desks"]
        self.assertEqual((final["id"], final["name"], final["cover"]), (desk["id"], "Viaje", "studio"))
        self.assertEqual(final["rev"], desk["rev"] + 1)
        self.env["TRICK_CALLER_ROLE"] = "guest"
        self.edit("create", name="Forbidden", fails=True)
        self.call("receipt", operation="create1", fails=True)

    def test_shared_membership_and_optimistic_revisions(self):
        self.sync()
        a, b = [self.edit("create", name=n)["desk"] for n in ("Trip", "Plan")]
        added = self.edit("add", desk=a, rev=1, ref="t:test.todo")
        self.assertTrue(self.edit("add", desk=a, rev=1, ref="t:test.notes")["conflict"])
        duplicate = self.edit("add", desk=a, rev=2, ref="t:test.todo")
        self.assertTrue(duplicate["duplicate"])
        self.assertEqual(added["focus"], duplicate["focus"])
        self.edit("add", desk=b, rev=1, ref="t:test.todo")
        self.edit("add", desk=b, rev=2, ref="t:test.foreign", fails=True)
        self.edit("remove", desk=a, rev=2, item=added["focus"])
        result = self.call("workspace")
        self.assertEqual(result["library"], APPS)
        self.assertEqual(result["rules"], [])
        first, second = result["desks"]
        self.assertEqual(first["items"], [])
        self.assertEqual(second["items"][0]["ref"], "t:test.todo")
        self.sync([])
        self.assertEqual(self.call("workspace")["desks"][1]["items"], second["items"])
        self.edit("add", desk=a, rev=3, ref="t:test.todo", fails=True)
        self.edit("add", desk="unknown", rev=1, ref="t:test.notes", fails=True)

    def supply(self, *items, fails=False):
        return self.call("supply_references", items=json.dumps(items), fails=fails)

    def test_exact_references_expiry_and_no_credentials(self):
        self.sync()
        note = {"kind": "note", "owner": "test.notes", "path": "Travel/Itinerary.md"}
        file = {"kind": "file", "file": "unique-booking.pdf", "name": "Hotel booking.pdf",
                "date": "2026-12-01"}
        for invalid in [{"kind": "view"}, dict(note, path="../no"), dict(note, owner="test.todo"),
                        dict(file, file="https://invalid/abc"), dict(file, file="x?ticket=secret"),
                        dict(file, file="x%2f.."), dict(file, date="yesterday"), dict(file, token="secret")]:
            self.supply(note, invalid, fails=True)
        self.assertEqual(self.call("workspace")["refs"], [])
        note_id, file_id = self.supply(note, file)["refs"]
        self.assertEqual(self.supply(note, file)["refs"], [note_id, file_id])
        desk = self.edit("create", name="Travel", include=file_id)["desk"]
        item = self.edit("add", desk=desk, rev=1, ref=note_id)["focus"]
        self.call("request_open", request="n", id=note_id)
        self.sync()
        target = self.call("resolve_request", request="n")["target"]
        self.assertEqual(target["path"], note["path"])
        self.assertEqual(target["id"], "test.notes")
        args = {"desk": desk, "item": item, "ref": file_id}
        self.call("media_target", **args, fails=True)
        args["item"] = self.call("workspace")["desks"][0]["items"][0]["id"]
        target = self.call("media_target", **args)
        self.assertEqual(target["file"], file["file"])
        self.assertNotIn("ticket", json.dumps(target))
        self.call("invalidate_reference", ref=file_id, revision=str(target["revision"]))
        self.call("media_target", **args, fails=True)
        self.assertNotIn("Hotel booking", json.dumps(self.call("workspace")))
        self.supply({"ref": note_id, "available": False})
        self.call("resolve_request", request="n", fails=True)
        self.assertNotIn("Itinerary", json.dumps(self.call("workspace")))
        self.assertEqual(self.call("workspace")["requests"]["n"], "unavailable")
        self.env["TRICK_CALLER_ROLE"] = "guest"
        self.supply(note, fails=True)
        self.call("media_target", **args, fails=True)

    def test_snapshots_are_explicit_short_lived_and_relink_keeps_placement(self):
        import sqlite3
        self.sync()
        note = {"kind": "note", "owner": "test.notes", "path": "Lists/Plan", "excerpt": "Example snapshot"}
        for extra in ({}, {"approved": True}, {"approved": True, "sensitive": True}):
            self.supply({**note, **extra})
            self.assertNotIn("snapshot", json.dumps(self.call("workspace")))
        ref, = self.supply(dict(note, approved=True, sensitive=False))["refs"]
        self.assertIn("Example snapshot", json.dumps(self.call("workspace")))
        desk = self.edit("create", name="My trip")["desk"]
        placement = self.edit("add", desk=desk, rev=1, ref=ref)["focus"]
        with sqlite3.connect(Path(self.env["TRICK_APP_SUPPORT"]) / "data.db") as db:
            db.execute("UPDATE refs SET expires = 0")
        self.assertNotIn("Example snapshot", json.dumps(self.call("workspace")))
        self.call("request_open", request="stale", id=ref, fails=True)
        moved, = self.supply({"kind":"note","owner":"test.notes","path":"New/Plan"})["refs"]
        self.assertNotEqual(moved, ref)
        self.edit("relink", desk=desk, rev=2, item=placement, ref="n:missing", fails=True)
        before = self.call("workspace")["desks"][0]["items"][0]
        self.assertEqual(before["ref"], ref)
        self.edit("relink", desk=desk, rev=2, item=placement, ref=moved)
        self.assertEqual(self.call("workspace")["desks"][0]["items"], [{"id": placement, "ref": moved}])
        self.sync([APPS[0]])
        self.assertEqual(self.call("workspace")["refs"], [])
