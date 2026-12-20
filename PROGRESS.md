# Project Brief progress and fixes

## Current status

**Phase 4 complete. Phase 5 is next.** A WebLLM worker generates editable, cited drafts in the [public demo](https://atharvaaa10.github.io/project-brief/). See the [implementation plan](TASKS.md).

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

| Item | Status | How to verify |
| --- | --- | --- |
| Model selection and first-run download | Pending | Measure download and generation on a typical laptop and check sample fallback on an unsupported browser. |
| Citation accuracy | Verified for sample links | Tightened the sample deliverables wording to match its cited excerpt. Live citation quality still needs labeled evaluation. |
| Conflicting evidence | Verified for sample | Both dates link to their source. The Markdown export reflects the selected date or lists both when the conflict is open. Verify persistence once the local API is built. |
| Input limits | Verified for Phase 3 | Three sources per tab. Each PDF supports up to 5 MB, 30 pages, and 80,000 extracted characters. Pasted notes are limited to 20,000 characters. Textless and malformed PDFs produce separate messages. |

## Next checkpoint

Implement the local project API and durable review history. Git was initialized under the Windows sandbox account. Git commands run as a different local account may require an explicit, repository-scoped trust setting.
