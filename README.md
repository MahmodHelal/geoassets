# GeoAssets

A geographic asset management system for a public-utilities organization: register assets on a map, track their condition, and view a simple dashboard. This project is part of the **AI-Assisted Software Development** assignment at SYAD, built with AI (Claude Code + OpenAI Codex + Google Antigravity) across a full six-phase lifecycle.

> **Current status (2026-12-14):** Phase 01 — Business Analysis.
> The Business Owner questions are ready to send. **No requirement has been approved yet, and there is no code.**

## Start here

| To see | File |
|---|---|
| **Questions for the Business Owner (awaiting answers)** | [`docs/01-business/BO_QUESTIONS_v1.md`](docs/01-business/BO_QUESTIONS_v1.md) · Arabic client copy: [`BO_QUESTIONS_v1_AR.md`](docs/01-business/client-copy-ar/BO_QUESTIONS_v1_AR.md) |
| The official assignment | [`docs/00-assignment/ASSIGNMENT.md`](docs/00-assignment/ASSIGNMENT.md) |
| The business requirements, as received | [`docs/00-assignment/BUSINESS_REQUIREMENTS.md`](docs/00-assignment/BUSINESS_REQUIREMENTS.md) |
| Official Arabic originals (authoritative) | [`docs/00-assignment/original-ar/`](docs/00-assignment/original-ar/) |
| Verbal guidance (meeting and voice notes) | [`docs/00-assignment/VERBAL_GUIDANCE.md`](docs/00-assignment/VERBAL_GUIDANCE.md) |
| Competitor research and its verification | [`docs/01-business/research/RESEARCH_NOTES.md`](docs/01-business/research/RESEARCH_NOTES.md) |
| Lifecycle and gates | [`methodology/lifecycle.md`](methodology/lifecycle.md) |
| Skill selection and why | [`methodology/skill-selection.md`](methodology/skill-selection.md) |
| Skill evaluations | [`methodology/evaluations/`](methodology/evaluations/) |
| Rules for the AI agents | [`AGENTS.md`](AGENTS.md) |
| Decisions log | [`docs/decisions-log.md`](docs/decisions-log.md) |
| Time log | [`docs/time-log.md`](docs/time-log.md) |
| AI usage log | [`docs/ai-usage-log.md`](docs/ai-usage-log.md) |

## Phase progress

| # | Phase | Status | Gate |
|---|---|---|---|
| 00 | Methodology & Setup | ✅ Ready for Phase 01: skills installed for the three agents (pinned in `skills-lock.json`), 3 custom skills evaluated, constitution v1.0.0. Specialised coverage for later phases (GIS, QA, API, performance, CI/CD) is planned — see the [skill register](methodology/skill-selection.md#7-skill-register-status) | — |
| 01 | Business Analysis | 🟡 Questions ready, awaiting the BO's answers | Approved Business |
| 02 | Product Design | ⏳ | Approved Design |
| 03 | Engineering Planning | ⏳ | ⛔ Management review before implementation |
| 04 | Implementation | ⏳ | — |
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
| Claude | Orchestrator: analysis, planning, review, assigning work |
| Codex | Implementation and independent technical review |
| Antigravity | Recording transcription and spoken-guidance reconciliation; research, design, GIS review, browser testing |

## Notes
- The repository is written in English. Client-facing copies for the Business Owner are kept in Arabic next to their English source.
- The recordings and their transcripts are **deliberately not included** (they contain internal discussion). What matters for the work is summarized in `VERBAL_GUIDANCE.md`.
- Every proposal in these files stays a **proposal** until the BO approves it in writing.
