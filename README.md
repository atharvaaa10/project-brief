# Project Brief

Project Brief turns scattered emails, meeting notes, and PDFs into an editable project brief. It links important details back to the source and flags conflicting requirements for review.

[Open the live interactive demo](https://atharvaaa10.github.io/project-brief/)

For example, a client email says a website should launch June 10. Kickoff notes say June 17. Project Brief shows both dates with their sources and lets the reviewer choose the agreed date before exporting.

## Current status

The interactive sample and source search are available on GitHub Pages. Live brief generation and persistent projects are upcoming phases.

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
