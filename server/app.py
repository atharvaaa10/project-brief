import os
import sqlite3
from contextlib import asynccontextmanager, contextmanager
from datetime import datetime, timezone
from pathlib import Path
from uuid import UUID, uuid4

from fastapi import FastAPI, HTTPException, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from .models import NewProject, NewRevision, Snapshot


ROOT = Path(__file__).resolve().parent.parent


@contextmanager
def connect(path: Path):
    connection = sqlite3.connect(path, timeout=5)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA foreign_keys = ON")
    try:
        yield connection
    finally:
        connection.close()


def initialize(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with connect(path) as db, db:
        db.execute("PRAGMA journal_mode = WAL").close()
        db.executescript("""
            CREATE TABLE IF NOT EXISTS projects (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL,
                head INTEGER NOT NULL CHECK(head >= 1)
            );
            CREATE TABLE IF NOT EXISTS revisions (
                project_id TEXT NOT NULL REFERENCES projects(id),
                revision INTEGER NOT NULL CHECK(revision >= 1),
                created_at TEXT NOT NULL,
                snapshot TEXT NOT NULL,
                PRIMARY KEY (project_id, revision)
            );
        """)


def timestamp():
    return datetime.now(timezone.utc).isoformat()


def project_summary(row):
    return {
        "id": row["id"], "title": row["title"], "head": row["head"],
        "createdAt": row["created_at"], "updatedAt": row["updated_at"],
    }


def project_row(db, project_id):
    row = db.execute("SELECT * FROM projects WHERE id = ?", (project_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "Project not found.")
    return row


def project_detail(db, project_id, revision=None):
    row = project_row(db, project_id)
    number = row["head"] if revision is None else revision
    saved = db.execute(
        "SELECT created_at, snapshot FROM revisions WHERE project_id = ? AND revision = ?",
        (project_id, number),
    ).fetchone()
    if saved is None:
        raise HTTPException(404, "Revision not found.")
    snapshot = Snapshot.model_validate_json(saved["snapshot"])
    return {
        **project_summary(row), "revision": number, "savedAt": saved["created_at"],
        "snapshot": snapshot.model_dump(by_alias=True),
    }


def create_app(db_path: Path | None = None, static_path: Path | None = None):
    database = db_path or Path(os.environ.get("PROJECT_BRIEF_DB_PATH", ROOT / ".project-brief/projects.sqlite3"))

    @asynccontextmanager
    async def lifespan(_: FastAPI):
        initialize(database)
        yield

    app = FastAPI(title="Project Brief Local", lifespan=lifespan)
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1"])

    @app.middleware("http")
    async def local_api(request: Request, call_next):
        if not request.url.path.startswith("/api/"):
            return await call_next(request)
        if request.method == "POST":
            origin = request.headers.get("origin")
            if origin is not None and origin != f"{request.url.scheme}://{request.url.netloc}":
                return JSONResponse({"detail": "Cross-origin writes are disabled."}, status_code=403)
            if request.headers.get("content-type", "").split(";", 1)[0].strip().lower() != "application/json":
                return JSONResponse({"detail": "Expected an application/json body."}, status_code=415)
        response = await call_next(request)
        response.headers["Cache-Control"] = "no-store"
        return response

    @app.get("/api/projects")
    def list_projects():
        with connect(database) as db:
            rows = db.execute("SELECT * FROM projects ORDER BY updated_at DESC, id")
            return [project_summary(row) for row in rows]

    @app.post("/api/projects", status_code=201)
    def create_project(payload: NewProject):
        project_id = str(uuid4())
        now = timestamp()
        snapshot = payload.snapshot.model_dump_json(by_alias=True)
        with connect(database) as db, db:
            db.execute(
                "INSERT INTO projects (id, title, created_at, updated_at, head) VALUES (?, ?, ?, ?, 1)",
                (project_id, payload.title, now, now),
            )
            db.execute("INSERT INTO revisions VALUES (?, 1, ?, ?)", (project_id, now, snapshot))
            return project_detail(db, project_id, 1)

    @app.get("/api/projects/{project_id}")
    def get_project(project_id: UUID):
        with connect(database) as db:
            return project_detail(db, str(project_id))

    @app.get("/api/projects/{project_id}/revisions")
    def list_revisions(project_id: UUID):
        key = str(project_id)
        with connect(database) as db:
            project_row(db, key)
            rows = db.execute(
                "SELECT revision, created_at FROM revisions WHERE project_id = ? ORDER BY revision DESC",
                (key,),
            )
            return [{"revision": row["revision"], "savedAt": row["created_at"]} for row in rows]

    @app.get("/api/projects/{project_id}/revisions/{revision}")
    def get_revision(project_id: UUID, revision: int):
        with connect(database) as db:
            return project_detail(db, str(project_id), revision)

    @app.post("/api/projects/{project_id}/revisions", status_code=201)
    def save_revision(project_id: UUID, payload: NewRevision):
        key = str(project_id)
        snapshot = payload.snapshot.model_dump_json(by_alias=True)
        with connect(database) as db, db:
            db.execute("BEGIN IMMEDIATE")
            head = project_row(db, key)["head"]
            if payload.base_revision != head:
                raise HTTPException(409, "A newer revision exists. Reopen the project before saving again.")
            revision = head + 1
            now = timestamp()
            db.execute("INSERT INTO revisions VALUES (?, ?, ?, ?)", (key, revision, now, snapshot))
            db.execute("UPDATE projects SET head = ?, updated_at = ? WHERE id = ?", (revision, now, key))
            return project_detail(db, key, revision)

    bundle = static_path or ROOT / "dist-local"
    if bundle.is_dir():
        app.mount("/", StaticFiles(directory=bundle, html=True), name="desktop")

    return app


app = create_app()
