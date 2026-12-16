# Orchestration Protocol — Claude, Codex, Antigravity

**Status:** v1 (2026-12-14). Binding for all agents; summarized in `AGENTS.md` §5.
**Why it exists:** on 2026-12-14 an agent session started directly by the Human Owner edited six files on `main` outside the review loop. The edits were reasonable, but nobody reviewed them, they sat uncommitted next to other work, and one of them broke a log's table format. One integrator and one path for every change prevents that.

## 1. Roles

| Role | Does | Never does |
|---|---|---|
| **Human Owner** | Decides; approves methodology, decisions (DEC-xx), and external actions outside the approved scope (routine pushes and merges inside it need no separate approval, DEC-86) | — |
| **Claude — orchestrator and integrator** | Routes tasks, writes briefs, dispatches Codex and AGY, reviews every output, edits `main`, commits | Pushes outside the approved scope without the Human Owner's OK (DEC-86); approves business or management decisions |
| **Codex — engineer and independent reviewer** | Independent review (read-only) in phases 01–03; implementation and automated tests after approval (phase 04+) | Commits; edits `main`'s working tree outside a delegated run |
| **Antigravity (AGY) — researcher, designer, field tester** | Research and competitors; transcription and guidance reconciliation (DEC-07); design and prototype; browser, GIS and accessibility testing | Commits; edits `main`'s working tree outside a delegated run |

## 2. One path for every task

**Proportional effort (DEC-69).** The path below is for work that is delegated or reviewed. Claude does routine tasks itself (status updates, log rows, small edits, link fixes) without dispatching another agent. Each major deliverable gets **one** independent review, scaled to its risk; the same artifact is reviewed again only after a material change or a new risk. Claude integrates without waiting on extra rounds; the Human Owner's approval for every push and external action (§1, `AGENTS.md` rule 7) is unchanged.


1. **Route** — Claude looks up the task in the routing table (§3) and the skill map (`skill-selection.md` §2).
2. **Brief** — a self-contained brief: goal, inputs, the skill to apply, what to leave untouched, output shape. The brief says "do not commit".
3. **Dispatch** — Codex via `codex-delegate`, AGY via `agy-delegate`. Reviews and research run `--read-only`; edits run in the delegate's sandbox and come back as a diff.
4. **Review** — Claude checks the output against the brief and sources (`code-review`, `verification-before-completion`, `phase-gate` as fits). Claims are re-checked, not trusted.
5. **Land** — Claude writes or applies the result on `main`, logs it in `docs/ai-usage-log.md` (agent + skill), and commits.
6. **Approve** — the Human Owner approves the push; routine pushes and merges inside the approved scope need no separate approval (DEC-86).

## 3. Routing table (current and next tasks)

| Task | Owner | Skill | Reviewer | Phase | Status |
|---|---|---|---|---|---|
| Independent review of the BO questionnaire | Codex (read-only) | geo-business-consultant | Claude | 01 | Dispatched 2026-12-14 |
| Re-verify competitors and Saudi sources in the research notes | AGY (read-only) | competitor-analysis + research | Claude | 01 | Dispatched 2026-12-14 |
| Meeting transcript: check coverage and extract guidance | AGY (DEC-07) | research + handoff | Claude | 00 | When the local transcription finishes |
| Record BO answers as decisions; Business Analysis v1.0 | Claude | geo-business-consultant | Codex (read-only, one review) | 01 | Done 2026-12-14 (`e19a2a5`); waiting for BO approval |
| Phase 01 gate | Claude | phase-gate | Human Owner | 01 | Re-run after BO approval of BA v1.0 (current: NO-GO) |
| Design and prototype | AGY | impeccable, prototype | Claude (critique), Codex (web-design-guidelines) | 02 | After gate 01 |
| Spec, plan, tasks, ADRs | Claude | speckit-*, domain-modeling, codebase-design | Codex | 03 | After gate 01; may run in parallel with the Phase 02 visual review (DEC-48) |
| Threat model, API contract | Codex | security-threat-model; reference api-contract-review | Claude | 03 | After gate 01; may run in parallel with the Phase 02 visual review (DEC-48) |
| Implementation (per task) | Codex | tdd, diagnosing-bugs | Claude (code-review) | 04 | After explicit approval of Engineering Planning and the Technical Specification (DEC-48) |
| Exploratory, GIS, accessibility testing | AGY | playwright-cli; reference test-engineering | Claude + Human Owner | 05 | After build |
| Release readiness | Claude | release-readiness | Human Owner | 06 | Before delivery |
| QA skills research review (GeoAssets part) | Claude; Codex and AGY read-only | research, verification-before-completion | Human Owner | 00 | Done 2026-12-14, committed in `e19a2a5`; see `qa-skills-research-review.md` |
| Install `skill-scanner` and scan installed skills | Claude | — (steps in `qa-skills-research-review.md` §6.1) | Human Owner | 00 | Waiting for approval |
| Third-party licence notices | Claude | — (no skill; reference cicd-deployment §7) | Human Owner | 00 | Done (closeout A-07, A-08); re-check when a skill is added |

## 4. When the Human Owner talks to Codex or AGY directly

Allowed, and sometimes faster. The agent then:
- works read-only, or on a branch named `agent/<codex|agy>/<topic>`, never on `main`'s working tree;
- does not commit to `main`;
- ends with a handoff note (`handoff` skill) in `docs/handoffs/<date>-<agent>-<topic>.md`: what was asked, what changed, what needs review.

Claude picks up the branch or note, reviews it like any delegated output, and lands it.

## 5. Parallel work

Agents run in parallel only on separate files. Two writers never touch the same file in one round. Read-only runs can always run in parallel.
