import json
import os
import subprocess
import tempfile
import unittest
from pathlib import Path

PACKAGE = Path(__file__).resolve().parents[2] / "com.juanelojga.desktop"
APPS = [
    {"id": "test.todo", "name": "Todo Lists", "icon": "checkmark-circle-02"},
    {"id": "test.notes", "name": "Notepad", "icon": "file-01"},
]


class DesktopTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.env = {
            "HOME": tmp.name,
            "PATH": os.environ["PATH"],
            "TRICK_ID": PACKAGE.name,
            "TRICK_APP_SUPPORT": tmp.name + "/store",
            "TRICK_CALLER_ROLE": "owner",
        }
        self.install()

    def install(self):
        subprocess.run(
            ["./install.sh"], cwd=PACKAGE, env=self.env, check=True, timeout=10
        )
        self.manifest = json.loads((PACKAGE / "manifest.json").read_text())

    def call(self, name, /, *, fails=False, **fields):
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
            env.update(
                {"TRICK_PAYLOAD_" + k.upper(): json.dumps(v) for k, v in fields.items()}
            )
        script = PACKAGE / spec["handler"]
        self.assertTrue(os.access(script, os.X_OK))
        run = subprocess.run(
            ["bash", str(script)],
            cwd=PACKAGE,
            env=env,
            check=True,
            capture_output=True,
            text=True,
            timeout=10,
        )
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

    def test_shared_previews_require_fresh_owner_request_and_exact_share(self):
        import sqlite3

        row = {
            "id": "one",
            "sender": "Ana Vega",
            "kind": "mention",
            "channel": "design",
            "text": "Private preview",
            "sent": 100,
            "unread": None,
        }
        args = dict(request="current", share="shared", status="ready")

        def supply(*rows, fails=False, **change):
            return self.call(
                "supply_channels",
                **(args | change),
                items=json.dumps(rows),
                fails=fails,
            )

        supply(row, fails=True)
        self.call("request_channels", request="old")
        self.call("request_channels", request="current")
        pending = self.call("workspace")
        self.assertLessEqual(
            pending["channels"]["expires"] - pending["serverTime"], 600
        )
        supply(row, request="old", fails=True)
        supply(row, share="", fails=True)
        supply(row, row, fails=True)
        for invalid in (dict(kind="general"), dict(unread=1), dict(text="a" * 141)):
            supply(row | invalid, fails=True)
        self.env["TRICK_CALLER_ROLE"] = "guest"
        supply(row, fails=True)
        self.call("request_channels", request="other", fails=True)
        self.env["TRICK_CALLER_ROLE"] = "owner"
        supply(row, dict(row, id="two", sent=200))
        supply(row, fails=True)
        data = self.call("workspace")
        self.assertEqual(data["channels"]["items"][0]["id"], "two")
        lifetime = data["channels"]["expires"] - data["serverTime"]
        self.assertGreater(lifetime, 15 * 60)
        self.assertLessEqual(lifetime, 20 * 60)
        self.assertEqual(self.call("workspace")["channels"], data["channels"])
        self.assertEqual(data["inbox"], [])
        self.call("request_open", request="wrong", id="s:other", fails=True)
        self.call("request_open", request="card", id="s:shared")
        with sqlite3.connect(Path(self.env["TRICK_APP_SUPPORT"]) / "data.db") as db:
            db.execute("UPDATE channel_preview SET expires = 0")
        self.call("resolve_request", request="card", fails=True)
        self.assertIsNone(self.call("workspace")["channels"])
        self.call("request_channels", request="late")
        self.sync([{"id": "com.adolfo.channels", "name": "Channels"}])
        supply(row, request="late", share="", fails=True)
        self.assertEqual(self.call("workspace")["channels"]["status"], "idle")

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
        self.assertTrue(
            all(i["read"] for i in arrived if i["id"] in {j["id"] for j in inbox})
        )

    def test_card_status_deduplication_and_revocation(self):
        self.sync()
        self.rule("app:test.todo", "cards")
        self.call("card_result", request="absent", status="ready")
        self.assertEqual(self.call("workspace")["inbox"], [])
        self.call("request_open", request="abc", id="test.todo")
        for _ in range(2):
            self.call("card_result", request="abc", status="ready")
        (item,) = self.call("workspace")["inbox"]
        self.assertTrue(item["reply"])
        self.assertEqual(
            self.call("alert_target", id=str(item["id"]))["source"], "app:test.todo"
        )
        self.assertFalse(self.call("workspace")["inbox"][0]["read"])
        self.sync([])
        self.call("alert_target", id=str(item["id"]), fails=True)
        (stale,) = self.call("workspace")["inbox"]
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

        return self.call(
            "edit_desks",
            operation=operation or uuid.uuid4().hex,
            change=json.dumps({"kind": kind, **data}),
            fails=fails,
        )

    def test_create_rename_and_recover_without_duplicating(self):
        self.edit("create", name=" ", fails=True)
        result = self.edit("create", operation="create1", name="Cuenca")
        self.assertEqual(
            result, self.edit("create", operation="create1", name="Cuenca")
        )
        self.assertEqual(result, self.call("receipt", operation="create1"))
        self.assertFalse(self.call("receipt", operation="missing")["found"])
        self.edit("create", operation="create1", name="Studio", fails=True)
        self.edit("create", name=" cuenca  ", fails=True)
        (desk,) = self.call("workspace")["desks"]
        self.assertEqual(desk["id"], result["desk"])
        self.edit(
            "rename", desk=desk["id"], rev=desk["rev"], name="Viaje", cover="studio"
        )
        conflict = self.edit("rename", desk=desk["id"], rev=desk["rev"], name="Stale")
        self.assertTrue(conflict["conflict"])
        (final,) = self.call("workspace")["desks"]
        self.assertEqual(
            (final["id"], final["name"], final["cover"]),
            (desk["id"], "Viaje", "studio"),
        )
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
        file = {
            "kind": "file",
            "file": "unique-booking.pdf",
            "name": "Hotel booking.pdf",
            "date": "2026-12-01",
        }
        for invalid in [
            {"kind": "view"},
            dict(note, path="../no"),
            dict(note, owner="test.todo"),
            dict(file, file="https://invalid/abc"),
            dict(file, file="x?ticket=secret"),
            dict(file, file="x%2f.."),
            dict(file, date="yesterday"),
            dict(file, token="secret"),
        ]:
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
        note = {
            "kind": "note",
            "owner": "test.notes",
            "path": "Lists/Plan",
            "excerpt": "Example snapshot",
        }
        for extra in ({}, {"approved": True}, {"approved": True, "sensitive": True}):
            self.supply({**note, **extra})
            self.assertNotIn("snapshot", json.dumps(self.call("workspace")))
        (ref,) = self.supply(dict(note, approved=True, sensitive=False))["refs"]
        self.assertIn("Example snapshot", json.dumps(self.call("workspace")))
        desk = self.edit("create", name="My trip")["desk"]
        placement = self.edit("add", desk=desk, rev=1, ref=ref)["focus"]
        with sqlite3.connect(Path(self.env["TRICK_APP_SUPPORT"]) / "data.db") as db:
            db.execute("UPDATE refs SET expires = 0")
        self.assertNotIn("Example snapshot", json.dumps(self.call("workspace")))
        self.call("request_open", request="stale", id=ref, fails=True)
        (moved,) = self.supply(
            {"kind": "note", "owner": "test.notes", "path": "New/Plan"}
        )["refs"]
        self.assertNotEqual(moved, ref)
        self.edit(
            "relink", desk=desk, rev=2, item=placement, ref="n:missing", fails=True
        )
        before = self.call("workspace")["desks"][0]["items"][0]
        self.assertEqual(before["ref"], ref)
        self.edit("relink", desk=desk, rev=2, item=placement, ref=moved)
        self.assertEqual(
            self.call("workspace")["desks"][0]["items"],
            [{"id": placement, "ref": moved}],
        )
        self.sync([APPS[0]])
        self.assertEqual(self.call("workspace")["refs"], [])

    def test_cross_desk_move_duplicate_rollback_and_selective_undo(self):
        self.sync()
        a = self.edit("create", name="A", include="t:test.todo")["desk"]
        b = self.edit("create", name="B")["desk"]
        item = self.call("workspace")["desks"][0]["items"][0]["id"]
        args = {"desk": a, "rev": 1, "item": item, "to": b, "toRev": 1}
        self.assertTrue(self.edit("move", **dict(args, toRev=2))["conflict"])
        self.assertEqual(
            [len(d["items"]) for d in self.call("workspace")["desks"]], [1, 0]
        )
        copy = self.edit("copy", **args)
        self.assertNotEqual(copy["focus"], item)
        self.assertTrue(self.edit("move", **dict(args, toRev=2))["duplicate"])
        self.assertEqual(
            [len(d["items"]) for d in self.call("workspace")["desks"]], [1, 1]
        )
        self.edit("undo", original=copy["operation"])
        moved = self.edit("move", **dict(args, toRev=3))
        self.assertEqual(
            [len(d["items"]) for d in self.call("workspace")["desks"]], [0, 1]
        )
        self.edit("add", desk=b, rev=4, ref="t:test.notes")
        self.edit("rename", desk=a, rev=2, name="Renamed")
        self.edit("undo", original=moved["operation"])
        first, second = self.call("workspace")["desks"]
        self.assertEqual(first["name"], "Renamed")
        self.assertEqual(first["items"], [{"id": item, "ref": "t:test.todo"}])
        self.assertEqual([i["ref"] for i in second["items"]], ["t:test.notes"])
        self.edit("undo", original=moved["operation"], fails=True)
        moved = self.edit(
            "move", desk=a, rev=first["rev"], item=item, to=b, toRev=second["rev"]
        )
        self.edit("add", desk=a, rev=first["rev"] + 1, ref="t:test.todo")
        self.assertTrue(self.edit("undo", original=moved["operation"])["conflict"])
        self.assertEqual(
            [len(d["items"]) for d in self.call("workspace")["desks"]], [1, 2]
        )

    def test_one_level_mixed_stacks_archive_and_guarded_restore(self):
        self.sync()
        n, f = self.supply(
            {"kind": "note", "owner": "test.notes", "path": "Travel/Plan"},
            {"kind": "file", "file": "a.pdf", "date": "2026-10-30"},
        )["refs"]
        desk = self.edit("create", name="Travel")["desk"]
        ids = [
            self.edit("add", desk=desk, rev=i + 1, ref=ref)["focus"]
            for i, ref in enumerate([n, f, "t:test.todo", "t:test.notes"])
        ]
        self.edit(
            "group", desk=desk, rev=5, name="Bad", items=[ids[0], ids[0]], fails=True
        )
        stack = self.edit("group", desk=desk, rev=5, name="Trip", items=ids[2::-1])[
            "focus"
        ]
        self.edit(
            "group", desk=desk, rev=6, name="Bad", items=[stack, ids[3]], fails=True
        )
        self.assertTrue(self.edit("add", desk=desk, rev=6, ref=n)["duplicate"])
        self.assertEqual(
            self.call("media_target", desk=desk, item=ids[1], ref=f)["file"], "a.pdf"
        )
        self.edit("finish", desk=desk, rev=6, fails=True)
        self.edit("finish", desk=desk, rev=6, confirmed=True)
        self.call("media_target", desk=desk, item=ids[1], ref=f, fails=True)
        self.assertTrue(
            self.edit("add", desk=desk, rev=7, ref="t:test.todo")["conflict"]
        )
        self.supply({"ref": n, "available": False})
        self.edit("restore", desk=desk, rev=7)
        restored = self.call("workspace")
        self.assertNotIn("Travel/Plan", json.dumps(restored))
        self.assertEqual(restored["library"], APPS)
        self.assertEqual(restored["desks"][0]["items"][0]["name"], "Trip")
        self.edit("ungroup", desk=desk, rev=8, item=stack)
        self.assertEqual(
            [i["id"] for i in self.call("workspace")["desks"][0]["items"]],
            ids[2::-1] + [ids[3]],
        )

    def draft(self, *items, request="source", name="Cuenca"):
        initial = self.call("request_rewind", request=request)
        self.assertEqual(initial["status"], "waiting")
        proposal = dict(request=request, name=name, items=json.dumps(items))
        ready = self.call("propose_desk", **proposal)
        self.assertEqual(ready, self.call("propose_desk", **proposal))
        self.assertEqual(initial["draft"], ready["draft"])
        return next(
            d for d in self.call("workspace")["drafts"] if d["id"] == ready["draft"]
        )

    @staticmethod
    def review(draft):
        return dict(
            draft=draft["id"],
            version=draft["version"],
            name=draft["name"],
            selected=[c["id"] for c in draft["choices"] if c.get("ref")],
        )

    def test_rewind_requires_an_owner_request_and_discard_ends_access(self):
        args = dict(request="source", items="[]", name="Cuenca")
        self.call("propose_desk", **args, fails=True)
        self.call("request_rewind", request="other")
        self.call(
            "propose_desk",
            request="other",
            name="Cuenca",
            items='["An excerpt from chat"]',
            fails=True,
        )
        self.call("fail_rewind", request="other")
        self.assertEqual(self.call("workspace")["drafts"][0]["status"], "failed")
        draft = self.draft()
        self.assertEqual(draft["choices"], [])
        self.edit("rewind", fails=True, **self.review(draft))
        self.env["TRICK_CALLER_ROLE"] = "guest"
        self.call("request_rewind", request="guest", fails=True)
        self.call("discard_draft", draft=draft["id"], fails=True)
        self.call("propose_desk", **args, fails=True)
        self.edit("rewind", fails=True, **self.review(draft))
        self.env["TRICK_CALLER_ROLE"] = "owner"
        self.call("discard_draft", draft=draft["id"])
        self.call("discard_draft", draft=draft["id"])
        self.call("propose_desk", **args, fails=True)
        self.assertNotIn("Cuenca", json.dumps(self.call("workspace")))
        self.assertEqual(self.call("workspace")["desks"], [])

    def test_rewind_selects_once_and_rechecks_references(self):
        self.sync()
        note, upload = self.supply(
            {"kind": "note", "owner": "test.notes", "path": "My trip/Plan.md"},
            {"kind": "file", "file": "booking.pdf", "date": "2026-12-11"},
        )["refs"]
        draft = self.draft("t:test.todo", note, upload, "t:absent", "t:test.todo", None)
        self.assertEqual(len(draft["choices"]), 5)
        self.assertNotIn("absent", json.dumps(draft))
        self.assertNotIn("My trip", json.dumps(draft))
        data = self.review(draft)
        self.assertEqual(len(data["selected"]), 3)
        for field in [
            dict(name=" "),
            dict(draft="other-account"),
            dict(selected=["injected"]),
            dict(selected=[draft["choices"][-1]["id"]]),
            dict(selected=[]),
        ]:
            self.edit("rewind", fails=True, **{**data, **field})
        self.supply({"ref": note, "available": False})
        self.assertTrue(self.edit("rewind", **data)["conflict"])
        before = self.call("workspace")
        self.assertEqual(before["desks"], [])
        data = self.review(before["drafts"][0])
        data["selected"] = data["selected"][1:]
        save = self.edit("rewind", operation="save", **data)
        self.assertEqual(save, self.edit("rewind", operation="save", **data))
        self.edit("rewind", operation="replay", fails=True, **data)
        after = self.call("workspace")
        self.assertEqual(after["drafts"], [])
        for key in ("library", "refs", "rules", "inbox", "requests"):
            self.assertEqual(before[key], after[key])
        (desk,) = after["desks"]
        self.assertEqual([x["ref"] for x in desk["items"]], [upload])
        self.edit("undo", original="save")
        self.assertTrue(self.call("workspace")["desks"][0]["archived"])

    def test_rewind_existing_desk_requires_fresh_comparison_and_protects_cards(self):
        self.sync()
        draft = self.draft("t:test.todo", "t:test.notes")
        data = self.review(draft)
        target = self.edit("create", name="CUENCA", include="t:test.todo")
        self.assertTrue(self.edit("rewind", **data)["conflict"])
        data.update(desk=target["desk"], rev=1)
        self.edit("rename", desk=target["desk"], rev=1, name="Cuenca", subtitle="New")
        self.assertTrue(self.edit("rewind", **data)["conflict"])
        data["rev"] = 2
        self.edit("rewind", **data, operation="approve")
        (desk,) = self.call("workspace")["desks"]
        self.assertEqual(
            [x["ref"] for x in desk["items"]], ["t:test.todo", "t:test.notes"]
        )
        self.assertEqual(desk["items"][0]["id"], target["focus"])
        self.call("request_open", request="card", id="d:" + desk["id"])
        self.assertEqual(
            self.call("resolve_request", request="card")["target"]["desk"], desk["id"]
        )
        self.edit("undo", original="approve")
        self.assertEqual(len(self.call("workspace")["desks"][0]["items"]), 1)
        archived = self.edit("finish", desk=desk["id"], rev=4, confirmed=True)
        self.assertTrue(archived["found"])
        self.call("resolve_request", request="card", fails=True)
        self.call("request_open", request="again", id="d:" + desk["id"], fails=True)

    def test_rewind_atomic_failure_concurrent_receipt_and_expiration(self):
        import sqlite3
        from concurrent.futures import ThreadPoolExecutor

        self.sync()
        draft = self.draft("t:test.todo", "t:test.notes")
        desk_id = self.edit("create", name=draft["name"])["desk"]
        desktop = self.call("workspace")["desks"][0]
        desktop["items"] = [
            {"id": str(i), "ref": f"t:previous.{i}"} for i in range(499)
        ]
        database = Path(self.env["TRICK_APP_SUPPORT"]) / "data.db"
        with sqlite3.connect(database) as db:
            db.execute("UPDATE desks SET body = ?", (json.dumps(desktop),))
        data = {**self.review(draft), "desk": desk_id, "rev": 1}
        self.edit("rewind", operation="too-many", fails=True, **data)
        self.assertFalse(self.call("receipt", operation="too-many")["found"])
        self.assertEqual(self.call("workspace")["desks"], [desktop])
        data["selected"] = data["selected"][:1]
        with ThreadPoolExecutor(max_workers=3) as pool:
            results = list(
                pool.map(
                    lambda _: self.edit("rewind", operation="save", **data), range(3)
                )
            )
        self.assertEqual(results, [results[0]] * 3)
        self.assertEqual(len(self.call("workspace")["desks"][0]["items"]), 500)
        newer = self.draft("t:test.todo", request="another", name="Other")
        with sqlite3.connect(database) as db:
            db.execute("UPDATE drafts SET created = 0")
        self.edit("rewind", fails=True, **self.review(newer))
        self.assertEqual(self.call("workspace")["drafts"], [])

    def test_packaged_manifest_matches_handlers_and_skill(self):
        import re

        runtime = subprocess.run(
            ["python3", "-B", "backend/app.py", "--manifest"],
            cwd=PACKAGE,
            env=self.env,
            check=True,
            capture_output=True,
            timeout=10,
        )
        self.assertEqual(self.manifest, json.loads(runtime.stdout))
        self.assertEqual(self.manifest["id"], PACKAGE.name)
        self.assertTrue((PACKAGE / self.manifest["entrypoint"]).is_file())
        skill = (PACKAGE / "SKILL.md").read_text()
        self.assertIn("name: " + PACKAGE.name + "\n", skill)
        registered = re.findall(
            r'@trick\.handler\("(\w+)"\)', (PACKAGE / "backend/app.py").read_text()
        )
        self.assertCountEqual(
            registered, [*self.manifest["queries"], *self.manifest["events"]]
        )
        for section, kind in [("queries", "Query"), ("events", "Event")]:
            self.assertEqual(
                set(re.findall(kind + r" `(\w+)`", skill)), set(self.manifest[section])
            )
            for definition in self.manifest[section].values():
                self.assertTrue(os.access(PACKAGE / definition["handler"], os.X_OK))
        for hook in ["install.sh", "uninstall.sh"]:
            self.assertTrue(os.access(PACKAGE / hook, os.X_OK))
