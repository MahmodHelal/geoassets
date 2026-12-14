# Verbal Guidance (kick-off meeting and voice notes)

> Source: kick-off meeting on 2026-12-08 and 5 voice notes (2026-12-09 and 2026-12-11), transcribed locally with faster-whisper.
> The recordings and transcripts are **not published** here. This file summarizes only the points that affect the work.
> ⚠ Automatic transcription of spoken Egyptian Arabic: the meaning is reliable, but not every word is.
> **Coverage (2026-12-14, after the first AGY review under DEC-07):**
> - Voice notes: 4 of 5 complete. The 12-11 13:33 note (143 s) has no text after 1:50; the last 33 s are unchecked.
> - Meeting (2 h 46 min 31 s): re-checked 2026-12-14 17:39 against the private transcript file. Local transcription (started earlier by Claude) is still running and has reached **2:07:54**; **2:07:54–2:46:31 (about 39 min) is not transcribed yet**. Claude read 2:00:00–2:07:54 privately: a methodology discussion around an example of a different product (a "map viewer": write the business as feature headings, then research each one in depth), consistent with G2 and G14, with no new GeoAssets requirement; AGY has not reviewed this part yet. Inside the transcribed part, about a dozen 30–60 s passages were lost by the transcription, and 1:16–1:46 is a break.
> - Ownership: future transcription and review belong to Antigravity (DEC-07); the transcription done so far was performed by Claude and stays recorded as such. Raw recordings and full transcripts stay outside the repository (DEC-04).
> - Review: Antigravity checked G1–G12 against the transcripts (all supported) and proposed new items; Claude checked those against the transcript text. Only items Claude could confirm are added below (G13–G18). Items that were interpretation or general discussion were not added.

| # | Guidance | Source | Effect on our work |
|---|---|---|---|
| G1 | The business requirements are incomplete **on purpose** and contain gaps. Go back to the client with questions. **Do not assume and continue.** | Voice note 12-11 | BO questions file before any spec |
| G2 | Act as a **consultant, not an executor**: study similar systems and come back with proposals, each with its pros and cons and which one is best. | Voice note 12-11 | Every question has options + a recommendation |
| G3 | **Traceability:** Features → Design → Tasks → Bugs → Release, all linked. | Voice note 12-11 | ID scheme in `AGENTS.md` |
| G4 | Evaluation covers the process and the quality of each phase on its own, and every decision will be challenged with **"why did you choose this?"** | Voice note 12-11 | Decisions log and ADRs |
| G5 | Every phase is written and approved: approved business → approved design → technical spec split into tasks → unit tests + implementation → test cases + bug reports → release (one build for the FE and one for the BE). | Voice note 12-09 | [`methodology/lifecycle.md`](../../methodology/lifecycle.md) |
| G6 | **Checkpoint:** stop at the Technical Specification and present it before implementation. | Voice note 12-09 | Mandatory gate in Phase 03 |
| G7 | Timeline: spec review was planned for Sunday 12-13, followed by about two days for implementation, testing and release. | Voice note 12-09 | ⚠ Needs confirmation (Q-38) |
| G8 | Governance (epics, follow-up tracking) is **not required now**. | Voice note 12-09 | Simple linking by IDs only |
| G9 | If anything about the process is unclear, come back and ask. | Voice note 12-09 | — |
| G10 | Business requirements must be written down so that any change is visible. Plans are written as Markdown and reviewed. **Plan, then execute**, and every task carries its own validations and tests. | Meeting 12-08 | `AGENTS.md` §3 |
| G11 | The Test / Quality Matrix is **deferred** for this stage. | Meeting 12-08 | No full matrix for now |
| G12 | Research into spec-driven development, BMAD and agent skills was viewed positively. | Meeting 12-08 | spec-kit as the spec tool |
| G13 | For this assignment, the manager acts as **the client (Business Owner)**: business questions go back to the manager, and nobody adds or approves business scope that the manager did not give. | Voice note 12-11 | Answers to the questionnaire come from the manager; affects Q-39 |
| G14 | When proposing, give each option's **advantages and disadvantages**, say which is best and which is weaker; do not just send questions to be answered. Research similar systems first, then come back with proposals. | Voice note 12-11 | Strengthens G2: options in the questionnaire need explicit pros and cons |
| G15 | Design should be built on a **design system plus UX reference patterns**, not separate components; screens must be good enough to show the client or top management before any code. A government design system was given as an example of something to build on. | Meeting 12-08 | Phase 02 deliverables; possible BO question on a required design system or branding |
| G16 | Technology and architecture are **left open**: there is no "best architecture" in general, only what fits this business. Ask, compare, and justify. | Meeting 12-08 | Phase 03 ADRs with alternatives; no stack chosen before then |
| G17 | Order inside the build: **unit tests, then implementation**, then testers write test cases and bug reports, then the FE and BE release. | Voice note 12-09 | Refines G5; `tdd` in Phase 04 |
| G18 | The technical specification reviews are **one by one**, and anyone who finishes earlier can ask for review sooner; the time given also covers finding the best skills. | Voice note 12-09 | Affects Q-38 (dates); skill choices will be discussed |
