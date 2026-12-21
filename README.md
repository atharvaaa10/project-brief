# Project Brief

Project Brief turns scattered emails, meeting notes, and PDFs into an editable project brief. It links important details back to the source and flags conflicting requirements for review.

[Open the live interactive demo](https://atharvaaa10.github.io/project-brief/) · [Read the walkthrough and evaluation results](docs/WALKTHROUGH.md)

For example, a client email says a website should launch June 10. Kickoff notes say June 17. Project Brief shows both dates with their sources and lets the reviewer choose the agreed date before exporting.

## Current status

The GitHub Pages app opens on an overview with a guided tutorial, a worked example, and a workspace for adding sources, finding evidence, and reviewing a draft. The local full-stack edition adds saved projects and revision history.

## Run locally

Run these commands in PowerShell with Node.js 24, npm, and Python 3.12.

```powershell
npm.cmd ci
npm.cmd run build:local
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r server/requirements.txt
.\.venv\Scripts\python.exe -m uvicorn server.app:app --host 127.0.0.1 --port 8000 --no-proxy-headers
```

Open [the local app](http://127.0.0.1:8000/), then select **Workspace**. Import sources, open **Review brief**, and use **Local projects** to name and save the reviewed brief. After restarting the server, select the saved project and choose **Open project**. Use **Revision history** to reopen a saved version. Saving from a historical version creates a new latest revision.

FastAPI serves the UI and API at the same local address. SQLite stores extracted source text, draft revisions, and review choices in `.project-brief/projects.sqlite3`. To use a different database file, set `PROJECT_BRIEF_DB_PATH` before starting the server.

For static frontend development, use `npm.cmd run dev`. The GitHub Pages build uses `npm.cmd run build` and writes to `dist/`. The local build writes to `dist-local/`.

Open **Example brief** to inspect either launch date's citation. Choose a date or leave the conflict open, then select **Export Markdown** to see the decision and open question in the downloaded brief.

## Search your own sources

In **Workspace → Add sources**, import up to three text PDFs or pasted notes. Open **Find evidence** and enter a phrase or select a brief section. Open a result to see the highlighted excerpt and its page number when available.

Each PDF can be up to 5 MB, 30 pages, and 80,000 extracted characters. Notes are limited to 20,000 characters. Use PDFs with selectable text. On the public demo, imports stay in the browser tab and are cleared on reload.

Run `npm.cmd test` to reproduce the keyword baseline. It found all six labeled passages within the top five results across six synthetic queries. The empty-result case is included in those queries.

## Generate a brief

After importing documents, open **Workspace → Review brief** and select **Generate brief**. The app retrieves passages for each section, then runs Qwen2.5-0.5B Instruct with WebLLM in a browser worker. First use downloads about 300 MB of model and runtime files. Use a WebGPU-capable browser with hardware acceleration. Search and the prepared example work independently. [Model files](https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f32_1-MLC/tree/main) · [WebLLM documentation](https://webllm.mlc.ai/docs/user/basic_usage.html)

Review each quote in its original context, select a date or leave it open, and export Markdown. Changes to extracted wording are marked reviewer-entered. Generation uses your device, and first-time model downloads come from public model hosts.

### Reproduce the browser evaluation

Run these commands on a machine with Microsoft Edge and WebGPU support. Keep the local preview running for the last command, or pass the public demo URL instead.

```powershell
npm.cmd install --no-save --package-lock=false playwright
npm.cmd run build
npm.cmd run preview
```

```powershell
node tests/evaluate-browser.mjs http://127.0.0.1:4173/
```

The runner imports labeled packets that cover conflicting dates, a missing deadline, and a PDF combined with a pasted note. It checks displayed citations against the original text, reports section coverage and visible date conflicts, and tests editing and export. The checked-in Node tests also cover malformed drafts and invalid evidence references.

Run `node tests/ui-browser.mjs http://127.0.0.1:4173/` against the public-mode preview to check the tutorial, direct page links, source navigation, and WebGPU fallback at desktop and mobile widths.

### Verify local storage

The API tests cover restart recovery, snapshot validation, competing saves, and transaction rollback. The Microsoft Edge browser check uses an isolated database and a shared reviewed-brief fixture.

```powershell
.\.venv\Scripts\python.exe -m pip install httpx==0.28.1
.\.venv\Scripts\python.exe -m unittest discover -s tests -p 'test_*.py' -v
npm.cmd install --no-save --package-lock=false playwright
npm.cmd run build:local
$env:PROJECT_BRIEF_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
node tests/local-browser.mjs
```

## GitHub Pages deployment

The [Pages workflow](.github/workflows/pages.yml) builds with Node.js 24 and publishes the static output from `dist/`. The app uses relative asset paths so it can run under `/<repository>/` on a GitHub Pages project site.

In the GitHub repository settings, choose **Pages → Build and deployment → Source → GitHub Actions**. Push to `main` or run **Deploy Project Brief to GitHub Pages** manually from the Actions tab. The deploy job records the published URL in the `github-pages` environment. [GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#configuring-a-publishing-source-for-your-github-pages-site)

## Project documents

- [PRD](PRD.md) defines the user, workflow, and release criteria.
- [Architecture](ARCHITECTURE.md) describes the two runtimes, data, and AI pipeline.
- [Tasks and phases](TASKS.md) tracks the build order and completion checks.
- [Progress and fixes](PROGRESS.md) records decisions, verification, and issues.
- [User trial](docs/USER_TRIAL.md) includes the kickoff packet and feedback prompts.
