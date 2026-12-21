# Project Brief product requirements

## Problem and audience

Project details arrive across emails, PDFs, and meeting notes. Before starting work, someone has to consolidate them, check which details were agreed, and follow up on gaps. Project Brief gives that person one place to prepare and review the kickoff brief.

The first audience is freelancers and small agencies that scope client projects. The brief uses general sections so internal teams, clubs, and student groups can use the same workflow.

## MVP workflow

1. Open a sample project or start with up to three text PDFs or pasted notes.
2. Generate a draft with the goal, deliverables, deadlines, and open questions.
3. Inspect source links in a split-view editor. Show the source text beside the selected brief item.
4. Review missing or conflicting information. For a conflict, show the competing values and their supporting sources. Allow the reviewer to choose a value or leave it open.
5. Edit and export the reviewed brief as Markdown. Include unresolved items in the export and identify reviewer-entered decisions.

## Release criteria

- A first-time visitor can open the prepared sample in one click without signing in or downloading a model.
- The overview and tutorial explain supported inputs, model requirements, review, and export before a visitor starts.
- Both dates in the sample conflict link to the actual supporting text. Resolving the conflict updates the brief and its export.
- On a supported browser, a visitor can generate a new brief from pasted notes and a text-based PDF. The UI communicates model download and generation progress.
- AI-generated claims presented as sourced have valid evidence references. Missing information appears as an open question. User edits are identified as reviewer-entered when the cited evidence no longer supports them.
- Local full-stack users can reopen a saved project and see its sources, brief, and review decisions after restarting the app.
- The public demo works with keyboard navigation and a layout that adapts to narrow screens. Unsupported live-generation environments still offer the sample.

## Initial evaluation

Create a small labeled set covering clear requirements, missing deadlines, two sources that disagree, and details hidden in longer documents. Report evidence recall at the retrieval cutoff, citation validity, and conflict precision and recall. Record the browser and device used for generation timing. Measure the baseline before setting quality targets.

## MVP boundaries

Scanned PDF OCR, inbox integrations, collaboration, billing, and shared cloud storage are future scope. The public demo is for portfolio use. Validate demand with a redacted client kickoff packet and observe how long a user takes to reach an approved brief.
