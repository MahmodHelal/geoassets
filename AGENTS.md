# AGENTS.md — Working Rules for All Agents (Claude / Codex / Antigravity)

Read this whole file before any task in this project.

## 1. The project
GeoAssets: a web system for managing geographic assets (registration on a map, status, dashboard), with an Arabic RTL and English LTR interface, on desktop and mobile.
Official requirements: `docs/00-assignment/BUSINESS_REQUIREMENTS.md` (English translation; the Arabic original in `docs/00-assignment/original-ar/` is authoritative). Verbal guidance: `docs/00-assignment/VERBAL_GUIDANCE.md`.

## 2. Lifecycle (the backbone)
Six phases, in order; each has written outputs and an approval. Details in `methodology/lifecycle.md`. The BO allows one overlap (DEC-48): Engineering Planning may start in parallel with the visual review of Product Design; Implementation still waits for explicit approval of Engineering Planning and the Technical Specification.
01 Business Analysis → 02 Product Design → 03 Engineering Planning → 04 Implementation → 05 Testing & QA → 06 Release.

spec-kit is the tool for specs/plan/tasks inside this lifecycle, not a replacement for it.

## 3. Fixed rules (non-negotiable)
1. **Never assume a business rule.** Any ambiguity becomes a question for the BO with options, pros/cons and a recommendation. A proposal stays "Proposed" until the BO approves it in writing and it is recorded in `docs/decisions-log.md`.
2. **Stop at the Technical Specification.** No production code before a recorded explicit approval of Engineering Planning and the Technical Specification by the manager (BO / management, DEC-48). `speckit-implement` and `speckit-converge` must not run before it.
3. **Plan, then execute.** Every task has a written plan in Markdown, with validations and tests, and tests come before code.
4. **Traceability:** Feature `F-xx` ← Screen/Design `D-xx` ← Task `T-xx` ← Test `TC-xx` ← Bug `B-xx` ← Release. Every output must point to the ID it comes from.
5. **Never say "done" without evidence** (command output, test result, screenshot). Use `verification-before-completion`.
6. **"Why?":** every technical or design decision is written with its alternatives and the reason for the choice (an ADR or a line in the decisions log).
7. **No push, merge, issue creation or any action on an external system** without the Human Owner's approval. Exception (DEC-86): routine pushes and merges inside the approved scope and permissions need no separate approval; anything outside that scope, or a start the BO has put on hold (DEC-93), still does.
8. **Log:** any significant AI use in `docs/ai-usage-log.md`, and time in `docs/time-log.md`.

## 4. GIS rules (from TerraLabAI/geoai-skills, reference only)
- Keep three choices apart: the CRS for data exchange (GeoJSON uses WGS84, lon/lat order), the CRS for storage, and the method for distances. Storage CRS and distance method are decided in a Phase 03 ADR, not assumed.
- Compute any distance or area in meters on geography/geodesic math, never in degrees.
- The BO imposes no organizational coordinate system; WGS84 is acceptable for data exchange, and storage and distance method are engineering decisions (DEC-35).
- Do not pick PostGIS, Leaflet or any technology before comparing alternatives in Phase 03.

## 5. Roles
| Agent | Role |
|---|---|
| Claude | Orchestrator, business analysis, specs and plan, review, consolidation |
| Codex | Independent technical review (read-only in phases 01–03), implementation and automated tests after approval |
| Antigravity | Recording transcription and reconciliation of spoken guidance, research and competitors, design and prototype, GIS review, browser testing |

### Orchestration (details: `methodology/orchestration.md`)
- **Claude is the only integrator:** it routes every task, dispatches Codex (`codex-delegate`) and AGY (`agy-delegate`) when delegation adds value, reviews their output, edits `main` and commits. Routine tasks are done directly; reviews are proportional to risk, one independent review per major deliverable unless it changes materially (DEC-69). Codex and AGY never commit and never edit `main`'s working tree outside a delegated run.
- If the Human Owner works with Codex or AGY directly, the agent works read-only or on a branch `agent/<codex|agy>/<topic>` and leaves a handoff note in `docs/handoffs/`; Claude reviews and lands it.
- Every push needs the Human Owner's approval.

### Recording transcription ownership
Antigravity owns future transcription and review of the project recordings and voice notes, including checking existing partial transcripts. Claude reviews the extracted guidance and its impact on requirements and methodology. This assignment does not change the historical record of transcription already performed by Claude.
- Use only recordings made available for this project through an authorized workflow. This role assignment does not authorize uploading private recordings or transcripts to an external service.
- Keep raw recordings and full transcripts outside the public repository under DEC-04. Publish only the reviewed, appropriate project-guidance summary in `docs/00-assignment/VERBAL_GUIDANCE.md`.
- Track each recording's coverage and timestamped evidence privately; identify uncertain words, missing segments, and conflicting statements rather than guessing.
- Distinguish verbatim transcription, interpretation, and proposed changes. Escalate unresolved ambiguity to the Human Owner.
- Do not mark a recording complete without checking its full duration. Do not treat transcription or an agent's interpretation as a new business approval.

## 6. Skills
List and reasons in `methodology/skill-selection.md`. Source and version of third-party skills in `skills-lock.json`.
- Claude: `.claude/skills/` — Codex and Antigravity: `.agents/skills/`.
- Do not install a new skill without reviewing its SKILL.md and scripts and getting approval.
- **Use the matching skill where it adds value (DEC-69).** Before starting, find the task in the phase map of `methodology/skill-selection.md` §2 and use that skill (by name for the 🔒 manual-only ones) when it improves the result or its consistency; skip it for trivial tasks the rules in this file already cover. Do not review the same output more than once without a reason, and do not let routine coordination or approvals become a bottleneck. Examples: BO questions or answers → `geo-business-consultant`; moving to the next phase → `phase-gate`; delivery → `release-readiness`; specs/plans/tasks → `speckit-*`; claiming "done" → `verification-before-completion`.
- If no installed skill fits, say so before starting and use the matching reference in `methodology/references/` instead. Do not install a skill to fill the gap without approval.
- Record the skill (or "no skill: <reason>") in the task's entry in `docs/ai-usage-log.md`.

## 7. Language
- Everything in the repository is in **English**: documents, logs, skills, code, commits.
- Documents sent to the Business Owner also get a formal Arabic copy under a `client-copy-ar/` folder next to the English source. The English file is the source; keep the two in sync.
- The official Arabic originals in `docs/00-assignment/original-ar/` are never edited.
