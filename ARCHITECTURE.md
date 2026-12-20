# Project Brief architecture

## Application runtimes

| Component | Public portfolio demo | Local full-stack edition |
| --- | --- | --- |
| UI | React, TypeScript, and Vite on GitHub Pages | Same React app with an API base URL |
| AI | WebLLM in a browser worker on supported devices | Same browser pipeline so generation behavior can be compared directly |
| Sources | Browser PDF parsing and pasted text | Browser parsing plus optional project persistence through the local API |
| Storage | Session state for uploaded sources and edits | FastAPI and SQLite for projects, source text, brief revisions, and decisions |

The public build needs no backend or API key. It bundles a synthetic sample and its prepared draft. The sample path loads independently of WebLLM. Live mode downloads model assets on first use. Document text goes through the browser pipeline, and the public build sends no document content to a backend. The local API binds to loopback for the single-user MVP.

## Ingestion and generation

1. Parse each text PDF or pasted note. Keep a source ID, title, page number for PDFs, and text offsets for excerpts. Surface failures such as an unreadable file or a PDF with no extractable text.
2. Split text into page or paragraph chunks. Start with keyword ranking and retrieve evidence separately for goals, deliverables, and deadlines. Keep multiple relevant excerpts for fields that can conflict. Compare with an embedding-based baseline once evaluation fixtures exist.
3. Select up to eight retrieved passages across the brief sections. Run a lazy-loaded WebLLM worker with Qwen2.5-0.5B Instruct and a structured schema. Ask for short, exact quotes with passage IDs and retain separate date candidates for review.
4. Validate every quote against its reported passage and section before display, and use the quote offsets for the source highlight. Keep explicit date candidates and open questions when the model omits them. For empty goal and deliverable sections, use explicitly labeled statements where available. Missing sections surface review prompts.
5. Render the draft and source viewer from the same data. Record reviewer decisions explicitly and generate Markdown from the reviewed brief.

## Data contract

| Record | Key fields |
| --- | --- |
| Project | ID, title, timestamps |
| Source | ID, project ID, title, type, extracted text or page text |
| Evidence reference | Source ID, chunk ID, page number when available, excerpt offsets |
| Brief revision | ID, project ID, revision number, section items, evidence references, open questions |
| Review decision | Revision ID, item ID, chosen or entered value, decision status, timestamp |

Keep the brief and evidence schema versioned in the repository. Use shared fixtures to verify the TypeScript frontend and Python API agree. Writes that save a new revision and its decisions should be atomic so a reload can never show a partially saved review.

## Runtime checks

- Detect browser support before downloading a model and keep parsing and inference responsive during long operations.
- Treat document contents as evidence, including any instructions embedded in the text. Pass only selected evidence to generation and render outputs as text.
- Decide file size, page count, model size, and context limits after testing laptops and narrow-screen browsers with the sample.
- Track generation runtime, evaluation metrics, and browser compatibility in the repo. Keep any demo fixtures synthetic or redacted.
