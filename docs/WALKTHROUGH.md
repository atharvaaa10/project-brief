# Project Brief walkthrough

[Open the live demo](https://atharvaaa10.github.io/project-brief/) · [Run the local edition](../README.md#run-locally)

## See the review workflow

1. Open the demo and choose **Explore example** to see the prepared Northstar website redesign brief. **Quick guide** explains the full workflow before you import anything.
2. Under **Launch date**, open the client email and kickoff notes citations. Each one highlights the passage that supports its date.
3. Select June 17, edit any part of the brief, and choose **Export Markdown**. The download records the chosen date and retains the open question about who approves the copy.

![Northstar sample with two proposed launch dates and the June 17 passage highlighted in the source viewer](images/sample-review.png)

## Generate a brief from new sources

1. Select **Workspace → Add sources**. Add the [sample scope PDF](https://atharvaaa10.github.io/project-brief/sources/northstar-scope.pdf) and paste the following note.

   > Project goal: Showcase recent case studies and increase client inquiries.
   >
   > Launch deadline: June 17.

2. Open **Review brief** and select **Generate brief** in a browser with WebGPU support. The first run downloads about 300 MB. The site shows separate load and generation states.
3. Inspect a citation from the PDF. The viewer opens the extracted source text with its page number. Edit a draft item to see its attribution change to **Reviewer-entered**.
4. Export the reviewed draft. To save and reopen it later, use **Local projects** in the [local edition](../README.md#run-locally).

The browser retrieves supporting passages before the model runs, limits the evidence it passes to the model, and checks each returned quote against the original passage. Explicit dates and open questions can also come from the retrieved text when the model misses them. Source text stays in the browser during generation.

## Measured results

- Keyword retrieval found **6 of 6 labeled passages in the top five** across six synthetic queries, including the no-match check.
- Across three synthetic generation packets, **11 of 11 displayed citations matched their source text** and **14 of 14 labeled phrases** appeared in their expected sections. The one packet with conflicting dates showed both candidates. Conflict precision and recall were each **1 of 1** on this small set.
- In the release check on the public site, model load took **29.7 s** and generation took **43.0 s** for the first packet. With the model cached, generation took **6.9–11.9 s** on the other two packets. A separate run of the local edition ranged from **7.5–78.0 s** for generation.
- The local restart check restored imported PDF text, edited wording, the selected date, and citations. Opening a historical snapshot and saving it produced a new revision.

The release evaluation ran in Edge 159 on one Windows machine with a hardware WebGPU adapter. Use the [evaluation commands](../README.md#reproduce-the-browser-evaluation) to repeat it. Customer adoption remains a question for the user trial.

## Current limits

- Search covers pasted notes and PDFs with selectable text. Each project can import up to three sources. Scanned pages without text need transcription before import.
- Generation depends on WebGPU and the quality of the passages retrieved. Check section placement, missed requirements, and proposed dates before approving a brief.
- The public demo keeps work in the current tab. The local edition saves extracted text and review history to SQLite on one computer.

[User trial instructions](USER_TRIAL.md)
