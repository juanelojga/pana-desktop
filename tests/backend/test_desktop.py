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
