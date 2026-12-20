# Project Brief

Project Brief turns scattered emails, meeting notes, and PDFs into an editable project brief. It links important details back to the source and flags conflicting requirements for review.

[Open the live interactive demo](https://atharvaaa10.github.io/project-brief/)

For example, a client email says a website should launch June 10. Kickoff notes say June 17. Project Brief shows both dates with their sources and lets the reviewer choose the agreed date before exporting.

## Current status

The interactive sample, source search, and on-device brief generation are available on GitHub Pages. Persistent projects are the next phase.

## Run locally

Run these commands in PowerShell with Node.js 24 and npm.

```powershell
npm.cmd ci
npm.cmd run dev
```

Open the local URL printed by Vite. To check and build the static production site, run `npm.cmd run build`. The build writes to `dist/`.

Open either launch date's citation to inspect its source. Choose a date or leave the conflict open, then select **Export Markdown** to see the decision and open question in the downloaded brief.

## Search your own sources

Select **Search sources** and add up to three text PDFs or pasted notes. Enter a phrase or select a brief section to retrieve matching passages. Open a result to see the highlighted excerpt in the extracted text and its page number when available.

Each PDF can be up to 5 MB, 30 pages, and 80,000 extracted characters. Notes are limited to 20,000 characters. Use PDFs with selectable text. Imports stay in the browser tab and are cleared on reload.

Run `npm.cmd test` to reproduce the keyword baseline. It found all six labeled passages within the top five results across six synthetic queries. The empty-result case is included in those queries.

## Generate a brief

From **Search sources**, import documents and select **Generate brief**. The app retrieves passages for each section, then runs Qwen2.5-0.5B Instruct with WebLLM in a browser worker. First use downloads about 300 MB of model and runtime files. Use a WebGPU-capable browser with hardware acceleration. Search and the prepared example work independently. [Model files](https://huggingface.co/mlc-ai/Qwen2.5-0.5B-Instruct-q4f32_1-MLC/tree/main) · [WebLLM documentation](https://webllm.mlc.ai/docs/user/basic_usage.html)

Review each quote in its original context, select a date or leave it open, and export Markdown. Changes to extracted wording are marked reviewer-entered. Your sources and draft stay in the tab, and first-time model downloads come from public model hosts.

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

## Planned demo

- **Try an example** opens a prepared website-redesign brief with clickable sources, a date conflict to resolve, and Markdown export.
- **Generate a brief** accepts PDFs and pasted text and runs live AI in supported browsers. The first run requires a model download.
- The public portfolio demo will use GitHub Pages and its default URL. The local full-stack edition will add persistent projects and review history through FastAPI and SQLite.

The MVP targets ₹0 in hosting, software, and AI API fees. Public demo generation uses the visitor's device. The sample walkthrough requires only a browser and an internet connection.

## GitHub Pages deployment

The [Pages workflow](.github/workflows/pages.yml) builds with Node.js 24 and publishes the static output from `dist/`. The app uses relative asset paths so it can run under `/<repository>/` on a GitHub Pages project site.

In the GitHub repository settings, choose **Pages → Build and deployment → Source → GitHub Actions**. Push to `main` or run **Deploy Project Brief to GitHub Pages** manually from the Actions tab. The deploy job records the published URL in the `github-pages` environment. [GitHub Pages setup guide](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site#configuring-a-publishing-source-for-your-github-pages-site)

## Project documents

- [PRD](PRD.md) defines the user, workflow, and release criteria.
- [Architecture](ARCHITECTURE.md) describes the two runtimes, data, and AI pipeline.
- [Tasks and phases](TASKS.md) tracks the build order and completion checks.
- [Progress and fixes](PROGRESS.md) records decisions, verification, and issues.
