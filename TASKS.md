# Project Brief implementation phases

The first public milestone is a sample that anyone can try. Live AI and local project persistence build on that same workflow. Keep the portfolio demo on the ₹0 architecture described in [Architecture](ARCHITECTURE.md).

## Phase 0 — Product planning · Complete

- [x] Define the target user, MVP workflow, and zero-fee constraint.
- [x] Document the public demo and local full-stack architecture.

**Done when** the [PRD](PRD.md) and architecture agree on the release scope.

## Phase 1 — Build the interactive sample · Complete

- [x] Initialize Git and scaffold React, TypeScript, and Vite.
- [x] Create a sample website-redesign project with a client email, kickoff notes, and a short PDF. Include two conflicting launch dates and one unanswered question.
- [x] Build the editable brief and side-by-side source viewer. Clicking a citation opens the matching excerpt.
- [x] Let the reviewer resolve or leave open the date conflict and export the resulting brief as Markdown.
- [x] Check keyboard navigation and the layout on a narrow screen.

**Done when** a visitor can open the prepared sample locally, inspect both dates, select one, and download a brief that reflects their decision.

## Phase 2 — Publish the portfolio demo · Complete

- [x] Add the GitHub Actions workflow for building and deploying the static site.
- [x] Connect a GitHub repository and enable GitHub Actions as its Pages publishing source.
- [x] Open the deployed site on desktop and at a narrow viewport. Check assets, citations, conflict review, and export using the actual public URL.
- [x] Add the verified URL to the [README](README.md).

**Done when** the public **Try an example** flow works without a sign-in or model download.

## Phase 3 — Import and search project sources · Complete

- [x] Accept up to three text-based PDFs or pasted notes and show useful errors for unreadable files or scans without extractable text.
- [x] Split extracted text into searchable passages with source IDs, page numbers where available, and excerpt offsets.
- [x] Retrieve relevant passages for each brief section using keyword ranking. The launch-date preset keeps candidates from multiple sources.
- [x] Create labeled fixtures for clear requirements, missing information, conflicting dates, and relevant details buried in longer documents. Measure how often the expected passage appears in the top results.

**Done when** the app finds the right source excerpts on labeled examples and can open those excerpts in the viewer.

## Phase 4 — Generate briefs with live AI · Complete

- [x] Test a small WebLLM model on a supported browser. Bound the input to eight retrieved passages and record cold and cached load timings.
- [x] Generate an editable draft from retrieved passages. Validate the draft structure and evidence references before display.
- [x] Show progress, unsupported-browser, and retry states. Keep the prepared sample accessible independently of live generation.
- [x] Measure citation validity, whether cited passages support the claims, conflict detection, and generation time. Keep the keyword baseline for this release.
- [x] Deploy the updated demo and verify generation from new inputs on a supported browser at the public URL.

**Done when** a visitor with a supported browser can turn new PDFs and notes into a cited brief, review unresolved details, and export it. The evaluation results are reproducible from the labeled fixtures.

## Phase 5 — Add local full-stack persistence · Complete

- [x] Implement a FastAPI and SQLite API for projects, source text, brief revisions, and review decisions.
- [x] Connect the existing UI to local save, reopen, and revision history.
- [x] Verify atomic saves and restart recovery. Add run commands and a walkthrough to the README.

**Done when** someone can follow the README from a fresh checkout, save a reviewed brief, and reopen it after restarting the local app.

## Phase 6 — Verify the release and test with a user · User trial pending

- [x] Check the public demo and local edition against the PRD release criteria. Record fixes and verification in [Progress and fixes](PROGRESS.md).
- [x] Publish a short walkthrough, evaluation results, and known limitations alongside the demo link.
- [x] Prepare a synthetic kickoff packet and feedback prompts for the [user trial](docs/USER_TRIAL.md).
- [ ] Ask a freelancer or small agency to try a redacted kickoff packet. Observe the time to a reviewed brief and which AI outputs they correct.

**Done when** the README links to the working demo, documents the local setup and measured results, and the progress log records feedback from a user trial.
