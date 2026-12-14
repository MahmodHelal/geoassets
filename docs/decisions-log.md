# Decisions Log

| ID | Date | Decision | Alternatives | Reason | Approved by |
|---|---|---|---|---|---|
| DEC-01 | 2026-12-14 | The backbone is the assignment's six phases; spec-kit is a tool inside them | spec-kit as the backbone, superpowers, BMAD | The assignment defines the phases; frameworks impose a competing structure | Human Owner |
| DEC-02 | 2026-12-14 | spec-kit installed with the `claude` integration only | Install it for all three agents | Only the Claude integration is multi-install safe per the documentation | Human Owner |
| DEC-03 | 2026-12-14 | Impeccable for design instead of UI UX Pro Max | UI UX Pro Max, frontend-design | Verified support for all three agents + critique/audit; the alternative's RTL claim is not in its docs. **Correction (2026-12-14):** that last reason was wrong (its SKILL.md documents RTL); the decision stands because it overlaps with Impeccable, which already covers design, critique and audit on all three agents, and it adds many scripts (see `methodology/skill-selection.md`) | Human Owner |
| DEC-04 | 2026-12-14 | Public repository without the recordings or their transcripts | Public with everything, private | The recordings contain internal discussion; the summary is in VERBAL_GUIDANCE | Human Owner |
| DEC-05 | 2026-12-14 | Install the skills for all phases now rather than phase by phase | Install each phase's skills when it starts | The Human Owner asked for full readiness before starting; implementation itself is still blocked until approval | Human Owner |
| DEC-06 | 2026-12-14 | The repository is written in English; documents for the BO also get a formal Arabic copy | Arabic throughout, bilingual everywhere | Easier to read for all reviewers; the client still receives Arabic | Human Owner |
| DEC-07 | 2026-12-14 | Assign future recording transcription and spoken-guidance reconciliation to AGY, with Claude reviewing extracted guidance | Retain transcription ownership with Claude | Human Owner explicitly requested AGY ownership in this chat based on its transcription ability; follow DEC-04 and existing approval boundaries | Human Owner (explicit request in the current chat) |
| DEC-08 | 2026-12-14 | Add skills for later phases only when their phase needs them, after review and approval; use checklists before new custom skills | Install all candidates now | Avoids premature stack choices and supply-chain risk; keeps the toolset small | Human Owner |
| DEC-09 | 2026-12-14 | Claude is the single integrator: every task is routed, briefed and dispatched by Claude (codex-delegate / agy-delegate), reviewed, then landed and committed by Claude; direct sessions with Codex or AGY work read-only or on an `agent/*` branch with a handoff note | Each agent edits and commits on its own | Unreviewed edits from a direct Codex session sat uncommitted on `main` and broke a log's format; one path keeps review and history clean | Human Owner |

> Business decisions are recorded here **only after** the BO answers.
