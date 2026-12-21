import json
import sqlite3
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import closing
from copy import deepcopy
from pathlib import Path
from tempfile import TemporaryDirectory

from fastapi.testclient import TestClient

from server.app import create_app


FIXTURE = json.loads(Path(__file__).with_name("project-v1.json").read_text(encoding="utf-8"))


class ProjectStorageTests(unittest.TestCase):
    def setUp(self):
        directory = TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.path = Path(directory.name) / "projects.sqlite3"

    def client(self):
        return TestClient(create_app(self.path), base_url="http://127.0.0.1:8000", raise_server_exceptions=False)

    def create(self, client, snapshot=FIXTURE):
        response = client.post("/api/projects", json={"title": "Onboarding", "snapshot": snapshot})
        self.assertEqual(response.status_code, 201, response.text)
        return "/api/projects/" + response.json()["id"]

    def test_restart_restores_review_and_previous_revision(self):
        with self.client() as client:
            url = self.create(client)
            revised = deepcopy(FIXTURE)
            revised["review"]["draft"]["goals"][0]["text"] = "Prepare a quick-start guide."
            revised["review"]["chosenDate"] = "dates-1"
            revised["sources"].pop()
            response = client.post(url + "/revisions", json={"baseRevision": 1, "snapshot": revised})
            self.assertEqual(response.status_code, 201)
            self.assertEqual(response.json()["snapshot"], revised)

        with self.client() as restarted:
            self.assertEqual(restarted.get("/api/projects").json()[0]["head"], 2)
            self.assertEqual(restarted.get(url).json()["snapshot"], revised)
            self.assertEqual(restarted.get(url + "/revisions/1").json()["snapshot"], FIXTURE)
            self.assertEqual([row["revision"] for row in restarted.get(url + "/revisions").json()], [2, 1])
            self.assertEqual(restarted.get(url + "/revisions/3").status_code, 404)

    def test_competing_writes_cannot_overwrite_head(self):
        with self.client() as client:
            url = self.create(client)

            def save(index):
                revision = deepcopy(FIXTURE)
                revision["review"]["chosenDate"] = "dates-" + str(index)
                return client.post(url + "/revisions", json={"baseRevision": 1, "snapshot": revision})

            with ThreadPoolExecutor(2) as pool:
                responses = list(pool.map(save, [0, 1]))
            self.assertEqual(sorted(response.status_code for response in responses), [201, 409])
            accepted = next(response.json() for response in responses if response.status_code == 201)
            self.assertEqual(client.get(url).json(), accepted)
            self.assertEqual(len(client.get(url + "/revisions").json()), 2)

    def test_failed_head_update_rolls_back_revision(self):
        with self.client() as client:
            url = self.create(client)
            with closing(sqlite3.connect(self.path)) as db, db:
                db.execute("""
                    CREATE TRIGGER fail_update BEFORE UPDATE ON projects
                    BEGIN SELECT RAISE(ABORT, 'test rollback'); END;
                """)
            response = client.post(url + "/revisions", json={"baseRevision": 1, "snapshot": FIXTURE})
            self.assertEqual(response.status_code, 500)
            self.assertEqual(client.get(url).json()["head"], 1)
            self.assertEqual(client.get(url + "/revisions/2").status_code, 404)

    def test_invalid_snapshot_and_cross_origin_write_are_rejected(self):
        with self.client() as client:
            invalid = deepcopy(FIXTURE)
            invalid["review"]["draft"]["dates"][0]["evidence"]["start"] = 10
            unsupported = {**FIXTURE, "schemaVersion": 2}
            wrong_decision = deepcopy(FIXTURE)
            wrong_decision["review"]["chosenDate"] = "missing"
            for snapshot in (invalid, unsupported, wrong_decision):
                with self.subTest(snapshot=snapshot):
                    response = client.post("/api/projects", json={"title": "Onboarding", "snapshot": snapshot})
                    self.assertEqual(response.status_code, 422, response.text)

            payload = {"title": "Onboarding", "snapshot": FIXTURE}
            response = client.post("/api/projects", json=payload, headers={"Origin": "https://example.com"})
            self.assertEqual(response.status_code, 403)
            self.assertEqual(client.post("/api/projects", content=json.dumps(payload)).status_code, 415)
            self.assertEqual(client.get("/api/projects").json(), [])
