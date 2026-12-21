# Project Brief progress and fixes

## Current status

**Phase 6 technical release checks passed.** The [public demo](https://atharvaaa10.github.io/project-brief/), [local edition](README.md#run-locally), and [walkthrough](docs/WALKTHROUGH.md) are ready. The target-user trial is pending. See the [implementation plan](TASKS.md).

## Interface and onboarding

The app has an overview, a four-step Quick Guide, an example review, and a workspace with separate routes for import, evidence search, and draft review. Guided steps and imported work persist as visitors switch pages in the same tab. The example still opens from the overview in one click.

Local browser checks passed at 1440, 390, and 320 CSS pixels. They covered browser back navigation, tutorial progress, drag-and-drop PDF import, evidence links, and the WebGPU fallback. Both builds and the local save, restart, and revision-history test passed.

The published redesign passed the same three viewport checks. All three live generation packets passed through the new workspace, with 11 source-matched citations and 14 labeled phrases. [Successful deployment run](https://github.com/atharvaaa10/project-brief/actions/runs/50736748267)

The [cover artwork](public/art/brief-cover.webp) was created with the built-in image generation tool and encoded as WebP. Generation prompt follows.

> A premium art-directed editorial still life for the right side of a wide dashboard hero for a product for reviewing project documents. Photorealistic scene with a small, neatly aligned stack of cream paper sheets and translucent dark emerald acetate report covers, two or three separated sheets slightly offset above it, and a subtle lime highlighter stroke on the top page. Paper contains only fine abstract ruled marks and a few understated diagram blocks, no readable words, no numbers, no logos, no UI mockup. Deep near-black forest green seamless tabletop and backdrop #101e1b, realistic soft shadows, directional side studio light, rich material textures, restrained modern design; view from above at a 40 degree angle. Arrange all visually important objects in the center-right, with generous dark negative space along the left edge for the application to place its own live type. Wide 3:2 landscape crop, clean striking silhouettes, premium print design, no people. Use-case: photorealistic-natural.

## Decisions recorded

| Decision | Reason |
| --- | --- |
| Start with small service teams and use general brief sections. | Freelancers and agencies provide a concrete first audience while the same workflow can serve other teams. |
| Put an interactive sample first in the public demo. | A recruiter can try the evidence and review workflow immediately, including on devices with limited GPU support. |
| Use browser inference for live generation. | It fits the ₹0 budget and avoids a model service running on the developer's machine. Treat browser compatibility and first-run download time as open engineering questions. |
| Add FastAPI and SQLite for local persistence. | The full-stack edition can demonstrate durable project and review workflows using the same UI. |

## Current fixes and open checks

The production build passed. Headless Edge checks covered keyboard citation focus, source PDF delivery, editing, resets, and export with both a resolved and unresolved deadline. The layout was checked at 1440, 390, and 320 CSS pixels.

GitHub Actions built and deployed the site successfully. At the public URL, Edge checks passed at 1440 and 390 CSS pixels for layout, citation navigation, deadline resolution, and Markdown download. The served PDF matched the local fixture byte for byte. Git now treats PDFs as binary to preserve their bytes across Windows and Linux checkouts. [Successful deployment run](https://github.com/atharvaaa10/project-brief/actions/runs/50464171143)

The Phase 3 baseline returned all six labeled passages within the top five across six synthetic queries, including a no-match check. Four retrieval tests pass and run in GitHub Actions. Edge checked the production build at 1440 and 320 CSS pixels, including a valid page-two match, malformed and textless PDFs, the source limit, keyboard focus, and imported text staying in the tab.

The first local WebGPU load took 30.5 s on this machine. Its draft omitted both launch dates and misclassified one as a deliverable. After adding per-section evidence checks and preserving explicit review items, the final cached runs loaded the model in 1.2–1.8 s and generated in 7.3–17.9 s. The three labeled packets included a PDF, a missing deadline, and a conflict. All 11 displayed citation spans matched their sources, all 14 labeled phrases were covered, and the only conflicting packet showed both date candidates. These observations come from a small synthetic set on one machine. The keyword baseline recovered all labeled passages in the existing retrieval fixtures, so the retrieval method stayed in place.

Edge also verified cancellation and retry, keyboard source navigation, and the sample and search flow with WebGPU disabled at 320 CSS pixels.

The same three packets passed on the published site with 11 verified citations and 14 expected phrases. The public run confirmed draft edits, reviewer date selection, and Markdown export. In a fresh Edge session model load took 27.9 s and generation took 36.5 s for the first packet. Subsequent loads took 1.1 s and generation took 6.2–11.8 s. [Successful deployment run](https://github.com/atharvaaa10/project-brief/actions/runs/50593512869)

The local app passed an Edge restart test at 320 CSS pixels using a fresh Python virtual environment and an isolated database. The test saved an imported PDF and pasted note, reopened their extracted text after a server restart, and confirmed draft edits, citations, a chosen date, and Markdown export. Restoring an older snapshot created a new revision. Four API tests passed, including a simulated rollback and simultaneous saves against the same revision. The public build excludes local project requests.

The FastAPI-served app also passed all three WebGPU packets with 11 source-matched citations and 14 expected phrases. Generation took 7.5–78.0 s across these packets on this machine. Saved projects also reopened and exported with WebGPU disabled in the restart test.

The public Pages build passed source search at 1440 and 390 CSS pixels. The published UI made no local API requests. [Successful deployment run](https://github.com/atharvaaa10/project-brief/actions/runs/50727673479)

## Release verification

- The public sample loaded directly and passed keyboard citation review and deadline export checks at 1440 and 320 CSS pixels with WebGPU disabled. Both date citations opened their supporting passages. The sample and fallback made no model or local API requests.
- On the public build with hardware WebGPU, Edge displayed model-load and generation progress. It passed all three labeled packets, including the PDF and pasted note, with 11 source-matched citations and 14 labeled phrases. The undated packet surfaced a deadline question. Editing and export preserved reviewer attribution and date selection.
- The local build and restart test passed again. It recovered PDF text, draft edits, citations, and the selected date, then saved a historical revision as a new revision. All nine Node tests and four API tests passed.

| Item | Status | How to verify |
| --- | --- | --- |
| Model selection and first-run download | Verified on Edge | The model uses about 300 MB on first use. The example and source search were tested with WebGPU disabled. |
| Citation accuracy | Verified on labeled packets and saved revisions | The browser fixture checked each displayed citation against its source. The API validated the same UTF-16 excerpt offsets, including a date following an emoji. |
| Conflicting evidence | Verified on labeled packets and after restart | The sample preserved both date candidates. The local browser test restored the selected date after restart and restored an earlier choice from history. |
| Input limits | Verified for Phase 3 | Three sources per tab. Each PDF supports up to 5 MB, 30 pages, and 80,000 extracted characters. Pasted notes are limited to 20,000 characters. Textless and malformed PDFs produce separate messages. |

## Next checkpoint

The [trial packet](docs/USER_TRIAL.md) is ready for a freelancer or small-agency reviewer. Record their time to an approved brief, what they corrected, and whether they would use it again. Participant feedback is pending.
