# GeoAssets

A **responsive web application** (desktop and mobile browsers, Arabic and English) for a public-utilities organization to register field assets on a map, track their condition and view a simple dashboard. Part of the **AI-Assisted Software Development** assignment at SYAD, built with Claude Code, OpenAI Codex and Google Antigravity across a six-phase lifecycle.

> **Current status (2026-12-14):** Phase 01 — Business Analysis.
> **This submission:** a clarification and research package for the Business Owner (52 questions, 7 proposals), **shared with the manager on 2026-12-14**. **No requirement is approved yet, and there is no code.**

## For the Business Owner and reviewers

| To see | File |
|---|---|
| **Questions to answer (formal Arabic)** | [`BO_QUESTIONS_v1_AR.md`](docs/01-business/client-copy-ar/BO_QUESTIONS_v1_AR.md) |
| Same questions, English source (canonical) | [`BO_QUESTIONS_v1.md`](docs/01-business/BO_QUESTIONS_v1.md) |
| Original requirements, as received (Arabic is authoritative) | [`original-ar/`](docs/00-assignment/original-ar/) · English: [`BUSINESS_REQUIREMENTS.md`](docs/00-assignment/BUSINESS_REQUIREMENTS.md) |
| Proposals P-01–P-07 | Section I of the questionnaire |
| Feature comparison with similar products | [`FEATURE_COMPARISON.md`](docs/01-business/research/FEATURE_COMPARISON.md) |
| Gap analysis and traceability (requirement → question → proposal) | [`GAP_ANALYSIS_v1.md`](docs/01-business/GAP_ANALYSIS_v1.md) |
| Replies tracked per question and proposal | [`BO_RESPONSES.md`](docs/01-business/BO_RESPONSES.md) |
| Readiness of this package, and open items | [`SUBMISSION_READINESS_v1.md`](docs/01-business/SUBMISSION_READINESS_v1.md) · [`CLOSEOUT_REGISTER.md`](docs/01-business/CLOSEOUT_REGISTER.md) |

**How to reply:** answer each question with an option letter (e.g. `Q-05: B`), or each subitem (`Q-24a: 5 m`), or write "agree with the recommendation". You may accept all 🟢 recommendations in one written line. No reply is not taken as agreement. Start with the 🔴 questions under "Decisions needed first" (all 16, in two batches). Do not post credentials, real asset data, sensitive locations, personal data or internal policies publicly; use an authorized private channel.

**What happens next:** the answers are recorded as decisions (done) → Business Analysis v1.0 is written (done, draft) → you approve the complete document once, by version → Product Design, with Engineering Planning allowed to start during the visual design review (DEC-48) → Engineering Planning and the Technical Specification, which you approve explicitly **before any code is written**.

**Decisions:** the BO answered all 52 questions and 7 proposals on 2026-12-14 and the follow-ups Q-53/Q-54 on 2026-12-15; every answer is a decision in [`decisions-log.md`](docs/decisions-log.md) (DEC-10–DEC-74), tracked in [`BO_RESPONSES.md`](docs/01-business/BO_RESPONSES.md). The [Business Analysis v1.0](docs/01-business/BUSINESS_ANALYSIS_v1.md) ([Arabic copy](docs/01-business/client-copy-ar/BUSINESS_ANALYSIS_v1_AR.md)) was **approved by the BO on 2026-12-15 (DEC-72)**; Product Design is authorized (DEC-73).

## Project files

| To see | File |
|---|---|
| The official assignment | [`docs/00-assignment/ASSIGNMENT.md`](docs/00-assignment/ASSIGNMENT.md) |
| Verbal guidance (meeting and voice notes) | [`docs/00-assignment/VERBAL_GUIDANCE.md`](docs/00-assignment/VERBAL_GUIDANCE.md) |
| Research notes and their verification | [`docs/01-business/research/RESEARCH_NOTES.md`](docs/01-business/research/RESEARCH_NOTES.md) |
| Lifecycle and gates | [`methodology/lifecycle.md`](methodology/lifecycle.md) |
| How the three AI agents work together | [`methodology/orchestration.md`](methodology/orchestration.md) |
| Skill selection and why | [`methodology/skill-selection.md`](methodology/skill-selection.md) |
| Skill evaluations | [`methodology/evaluations/`](methodology/evaluations/) |
| Rules for the AI agents | [`AGENTS.md`](AGENTS.md) |
| Decisions, time and AI usage logs | [`decisions-log.md`](docs/decisions-log.md) · [`time-log.md`](docs/time-log.md) · [`ai-usage-log.md`](docs/ai-usage-log.md) |
| Third-party licences | [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) |

## Phase progress

| # | Phase | Status | Gate |
|---|---|---|---|
| 00 | Methodology & Setup | ✅ Ready for Phase 01: skills installed for the three agents (pinned in `skills-lock.json`), 3 custom skills evaluated, constitution v1.1.0. Specialised coverage for later phases (GIS, QA, API, performance, CI/CD) is planned — see the [skill register](methodology/skill-selection.md#7-skill-register-status) | — |
| 01 | Business Analysis | ✅ [Business Analysis v1.0](docs/01-business/BUSINESS_ANALYSIS_v1.md) approved by the BO on 2026-12-15 (DEC-72); gate 01 → 02: [GO](docs/gates/GATE-01-2026-12-15.md) | Approved Business (BO) ✅ |
| 02 | Product Design | 🟡 Functional direction approved by the BO on 2026-12-16 (DEC-89); visual review of the [interactive prototype](docs/02-design/prototype/index.html) continues — [Design Spec v1](docs/02-design/DESIGN_SPEC_v1.md) | Approved Design |
| 03 | Engineering Planning | ✅ Approved by the BO on 2026-12-16 (DEC-90; answers DEC-75–DEC-88): [approval pack](docs/03-technical/APPROVAL_PACK_v1.md) ([Arabic](docs/03-technical/client-copy-ar/APPROVAL_PACK_v1_AR.md)), [project spec](docs/03-technical/TECH_SPEC_PROJECT_v1.md), [ADRs](docs/03-technical/adr/), [feature design](docs/03-technical/FEATURE_DESIGN_v1.md), [tasks](docs/03-technical/TASKS_v1.md), [plan](docs/03-technical/EXECUTION_PLAN_v1.md); gate 03 → 04: [GO](docs/gates/GATE-03-2026-12-16.md); peer review [Q&A](docs/03-technical/reviews/PEER_REVIEW_2026-12-20.md); BO go 2026-12-20 (DEC-94) | Technical Specification ✅ |
| 04 | Implementation | 🟡 Started 2026-12-20 (DEC-94): wave 1 from T-01, per [TASKS_v1](docs/03-technical/TASKS_v1.md) | — |
| 05 | Testing & QA | ⏳ | Exit criteria |
| 06 | Release & Delivery | ⏳ | A working build |

## Repository layout

```
AGENTS.md / CLAUDE.md     Working rules for all agents
skills-lock.json          Source + commit + hash of every third-party skill
.claude/skills/           Claude's skills (incl. spec-kit and the custom skills)
.agents/skills/           Skills for Codex and Antigravity
.specify/                 spec-kit (templates + constitution)
methodology/              Lifecycle, skill selection, evaluations, master prompt
docs/00-assignment/       Assignment and requirements (English + Arabic originals)
docs/01-business/         Questions, research, and later the Approved Business
docs/02-design/ ...       Later phases
```

## Roles

| Role | Responsibility |
|---|---|
| Business Owner | Answers questions and approves requirements (the only decision maker on business) |
| Management | Reviews the Technical Specification before implementation |
| Participant (Human Owner) | Runs the lifecycle, talks to the BO, reviews and approves all AI output |
| Claude | Orchestrator and only integrator: analysis, planning, review, assigning work, committing reviewed changes |
| Codex | Implementation and independent technical review |
| Antigravity | Recording transcription and spoken-guidance reconciliation; research, design, GIS review, browser testing |

## Notes
- The repository is written in English. Client-facing copies for the Business Owner are kept in Arabic next to their English source.
- The recordings and their transcripts are **deliberately not included** (they contain internal discussion). What matters for the work is summarized in `VERBAL_GUIDANCE.md`.
- Every proposal in these files stays a **proposal** until the BO approves it in writing.
