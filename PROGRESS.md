# Project Brief progress and fixes

## Current status

**Phase 3 complete. Phase 4 is next.** The [demo](https://atharvaaa10.github.io/project-brief/) includes the Northstar example and a browser-based source workspace for PDFs and pasted notes. Source search retrieves evidence for review. Live brief generation remains on the [implementation plan](TASKS.md).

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

| Item | Status | How to verify |
| --- | --- | --- |
| Model selection and first-run download | Pending | Measure download and generation on a typical laptop and check sample fallback on an unsupported browser. |
| Citation accuracy | Verified for sample links | Tightened the sample deliverables wording to match its cited excerpt. Live citation quality still needs labeled evaluation. |
| Conflicting evidence | Verified for sample | Both dates link to their source. The Markdown export reflects the selected date or lists both when the conflict is open. Verify persistence once the local API is built. |
| Input limits | Verified for Phase 3 | Three sources per tab. Each PDF supports up to 5 MB, 30 pages, and 80,000 extracted characters. Pasted notes are limited to 20,000 characters. Textless and malformed PDFs produce separate messages. |

## Next checkpoint

Test a small browser model with the retrieved evidence and measure model download and generation time. Git was initialized under the Windows sandbox account. Git commands run as a different local account may require an explicit, repository-scoped trust setting.
