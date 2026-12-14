# Verbal Guidance (kick-off meeting and voice notes)

> Source: kick-off meeting on 2026-12-08 and 5 voice notes (2026-12-09 and 2026-12-11), transcribed locally with faster-whisper.
> The recordings and transcripts are **not published** here. This file summarizes only the points that affect the work.
> ⚠ Automatic transcription of spoken Egyptian Arabic: the meaning is reliable, but not every word is.
> **Coverage (2026-12-14):** the 5 voice notes are fully transcribed. The meeting recording (about 2 h 46 min) is still being transcribed locally; about the first 1 h 55 min is done. G10–G12 come from that part. The rest of the meeting has **not** been reviewed, so guidance from it may still be missing. Under DEC-07, Antigravity reviews the full transcript and Claude reviews what it extracts; that review has not started (see the closeout register, A-06).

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
