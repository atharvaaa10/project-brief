# Project Brief progress and fixes

## Current status

**Phase 1 complete. Phase 2 is next.** The interactive Northstar example runs locally with cited sources, editable sections, deadline review, and Markdown export. Public deployment and live AI are pending. See the [implementation plan](TASKS.md).

## Decisions recorded

| Decision | Reason |
| --- | --- |
| Start with small service teams and use general brief sections. | Freelancers and agencies provide a concrete first audience while the same workflow can serve other teams. |
| Put an interactive sample first in the public demo. | A recruiter can try the evidence and review workflow immediately, including on devices with limited GPU support. |
| Use browser inference for live generation. | It fits the ₹0 budget and avoids a model service running on the developer's machine. Treat browser compatibility and first-run download time as open engineering questions. |
| Add FastAPI and SQLite for local persistence. | The full-stack edition can demonstrate durable project and review workflows using the same UI. |

## Current fixes and open checks

The production build passed. Headless Edge checks covered keyboard citation focus, source PDF delivery, editing, resets, and export with both a resolved and unresolved deadline. The layout was checked at 1440, 390, and 320 CSS pixels.

| Item | Status | How to verify |
| --- | --- | --- |
| Model selection and first-run download | Pending | Measure download and generation on a typical laptop and check sample fallback on an unsupported browser. |
| Citation accuracy | Verified for sample links | Tightened the sample deliverables wording to match its cited excerpt. Live citation quality still needs labeled evaluation. |
| Conflicting evidence | Verified for sample | Both dates link to their source. The Markdown export reflects the selected date or lists both when the conflict is open. Verify persistence once the local API is built. |
| Input limits | Pending | Test a text PDF, a scanned PDF, and a long pasted note. Use the results to document supported limits. |

## Next checkpoint

Configure GitHub Pages and verify the sample at its public URL. Git was initialized under the Windows sandbox account. Git commands run as a different local account may require an explicit, repository-scoped trust setting.
